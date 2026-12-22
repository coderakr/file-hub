import { categoryOf, type User } from "@/lib/types";
import { storageQuota } from "@/lib/storage-policy";
import {
  MAX_FILE_SIZE,
  UPLOAD_LIFETIME_MS,
  UPLOAD_PART_SIZE,
  partCount,
  partSize,
} from "@/lib/uploads";
import { randomUUID } from "node:crypto";
import type { PoolClient } from "pg";
import { query, transaction } from "../db";
import { fail } from "../errors";
import {
  abortMultipart,
  beginMultipart,
  completeMultipart,
  deleteObject,
  listUploadedParts,
  objectSize,
  signUploadPart,
} from "../storage";
import { validateName } from "../validation";

type Upload = {
  id: string;
  user_id: string;
  name: string;
  size: string;
  mime: string;
  folder: string | null;
  object_key: string;
  upload_id: string | null;
  created: string;
  status: string;
};

function requireUploadAccount(user: User) {
  if (user.guest) fail(403, "Sign in or create an account to upload files.");
}

/** Keep quota decisions serialized, including uploads reserved before a limit change. */
async function checkStorageQuota(
  client: PoolClient,
  userId: string,
  additionalBytes = 0,
) {
  const [owner] = await query(
    "SELECT quota FROM filehub.users WHERE id=$1 FOR UPDATE",
    [userId],
    client,
  );
  const [usage] = await query(
    `SELECT (SELECT COALESCE(SUM(size),0) FROM filehub.files WHERE user_id=$1)
          + (SELECT COALESCE(SUM(size),0) FROM filehub.uploads WHERE user_id=$1) AS total`,
    [userId],
    client,
  );
  if (Number(usage.total) + additionalBytes > storageQuota(Number(owner.quota)))
    fail(
      413,
      "Storage limit reached. Delete files from trash or cancel pending uploads to free up space.",
    );
}

export async function startUpload(user: User, data: Record<string, unknown>) {
  requireUploadAccount(user);
  const name = validateName(data.name);
  const size = Number(data.size);
  if (!Number.isSafeInteger(size) || size <= 0)
    fail(400, "Choose a file with a valid, nonzero size.");
  if (size > MAX_FILE_SIZE)
    fail(413, "Files must fit within your 100 MB storage limit.");
  const mime =
    typeof data.mime === "string" &&
    data.mime.length < 200 &&
    /^[\w.+-]+\/[\w.+-]+$/.test(data.mime)
      ? data.mime
      : "application/octet-stream";
  const folder = data.folder || null;
  if (
    folder &&
    !(
      await query("SELECT id FROM filehub.folders WHERE id=$1 AND user_id=$2", [
        folder,
        user.id,
      ])
    ).length
  )
    fail(400, "Folder not found.");
  const id = randomUUID();
  const key = `${user.id}/${id}`;

  // Serialize reservations per owner so concurrent uploads cannot exceed quota.
  await transaction(async (client) => {
    await checkStorageQuota(client, user.id, size);
    await query(
      `INSERT INTO filehub.uploads (id,user_id,name,size,mime,folder,object_key,created)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [id, user.id, name, size, mime, folder, key, Date.now()],
      client,
    );
  });

  let remote: string | undefined;
  try {
    remote = await beginMultipart(key, mime);
    await query("UPDATE filehub.uploads SET upload_id=$1 WHERE id=$2", [
      remote,
      id,
    ]);
  } catch (error) {
    if (remote) await abortMultipart(key, remote);
    await query("DELETE FROM filehub.uploads WHERE id=$1", [id]);
    throw error;
  }
  return { id, chunkSize: UPLOAD_PART_SIZE };
}

async function lockedUpload(client: PoolClient, id: string, userId: string) {
  const [upload] = await query<Upload>(
    "SELECT * FROM filehub.uploads WHERE id=$1 AND user_id=$2 FOR UPDATE",
    [id, userId],
    client,
  );
  return upload;
}

function requirePending(
  upload: Upload | undefined,
): asserts upload is Upload & { upload_id: string } {
  if (!upload) fail(404, "Upload not found.");
  if (!upload.upload_id || upload.status !== "pending")
    fail(409, "Upload is not ready.");
  if (Number(upload.created) + UPLOAD_LIFETIME_MS < Date.now())
    fail(410, "Upload expired. Please start again.");
}

export async function authorizePart(user: User, id: string, part: number) {
  requireUploadAccount(user);
  return transaction(async (client) => {
    const upload = await lockedUpload(client, id, user.id);
    requirePending(upload);
    await checkStorageQuota(client, user.id);
    const size = Number(upload.size);
    if (!Number.isInteger(part) || part < 1 || part > partCount(size))
      fail(400, "Invalid upload part.");
    return {
      url: await signUploadPart(
        upload.object_key,
        upload.upload_id,
        part,
        partSize(size, part),
      ),
      expiresIn: 300,
    };
  });
}

export async function finishUpload(user: User, id: string) {
  requireUploadAccount(user);
  return transaction(async (client) => {
    // Hold the row lock across storage calls. Completion, cancellation and cleanup
    // cannot race, and a crashed request releases the lock automatically.
    const upload = await lockedUpload(client, id, user.id);
    if (!upload) {
      const existing = await query(
        "SELECT id FROM filehub.files WHERE id=$1 AND user_id=$2",
        [id, user.id],
        client,
      );
      if (existing.length) return { ok: true }; // Safe retry after a lost response.
    }
    requirePending(upload);
    await checkStorageQuota(client, user.id);
    const expected = Number(upload.size);
    let storedSize = await objectSize(upload.object_key);
    // Recover if S3 completed but the previous database transaction did not commit.
    if (storedSize === null) {
      const parts = await listUploadedParts(
        upload.object_key,
        upload.upload_id,
      );
      if (
        parts.length !== partCount(expected) ||
        parts.some(
          (p, index) =>
            p.part !== index + 1 || p.size !== partSize(expected, index + 1),
        )
      )
        fail(
          400,
          "Upload parts are missing or do not match the reserved file size.",
        );
      await completeMultipart(upload.object_key, upload.upload_id, parts);
      storedSize = await objectSize(upload.object_key);
    }
    if (storedSize !== expected)
      fail(400, "Stored file size does not match the upload.");
    await query(
      `INSERT INTO filehub.files (id,user_id,name,size,mime,category,folder,object_key)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        id,
        user.id,
        upload.name,
        expected,
        upload.mime,
        categoryOf(upload.mime, upload.name),
        upload.folder,
        upload.object_key,
      ],
      client,
    );
    await query("DELETE FROM filehub.uploads WHERE id=$1", [id], client);
    await query(
      "INSERT INTO filehub.activity (id,user_id,action,name) VALUES ($1,$2,'uploaded',$3)",
      [randomUUID(), user.id, upload.name],
      client,
    );
    return { ok: true };
  });
}

export async function cancelUpload(user: User, id: string) {
  await transaction(async (client) => {
    const upload = await lockedUpload(client, id, user.id);
    if (!upload) return; // Repeated cancellation is harmless, including after completion.
    if (upload.upload_id)
      await abortMultipart(upload.object_key, upload.upload_id);
    // Also remove an object completed before a failed database commit.
    await deleteObject(upload.object_key);
    await query("DELETE FROM filehub.uploads WHERE id=$1", [id], client);
  });
  return { ok: true };
}
