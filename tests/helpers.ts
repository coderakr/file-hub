import { Pool } from "pg";
import { loadEnvConfig } from "@next/env";
import {
  S3Client,
  AbortMultipartUploadCommand,
  DeleteObjectsCommand,
} from "@aws-sdk/client-s3";
import { storageOptions } from "../lib/server/storage-options.mjs";

loadEnvConfig(process.cwd());
export const createdUsers: string[] = [];

/** Remove only accounts/objects created by this worker, even after an assertion fails. */
export async function cleanupTestUsers() {
  if (!createdUsers.length) return;
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const s3 = new S3Client(storageOptions());
  try {
    const { rows: uploads } = await pool.query(
      "SELECT object_key,upload_id FROM filehub.uploads WHERE user_id=ANY($1::text[])",
      [createdUsers],
    );
    for (const upload of uploads) {
      if (upload.upload_id)
        await s3
          .send(
            new AbortMultipartUploadCommand({
              Bucket: process.env.S3_BUCKET,
              Key: upload.object_key,
              UploadId: upload.upload_id,
            }),
          )
          .catch((error) => {
            if (error.name !== "NoSuchUpload") throw error;
          });
    }
    const { rows: objects } = await pool.query(
      "SELECT object_key FROM filehub.files WHERE user_id=ANY($1::text[])",
      [createdUsers],
    );
    const keys = [...uploads, ...objects].map((row) => ({
      Key: row.object_key,
    }));
    if (keys.length)
      await s3.send(
        new DeleteObjectsCommand({
          Bucket: process.env.S3_BUCKET,
          Delete: { Objects: keys },
        }),
      );
    for (const table of ["uploads", "files", "activity", "folders", "sessions"])
      await pool.query(
        `DELETE FROM filehub.${table} WHERE user_id=ANY($1::text[])`,
        [createdUsers],
      );
    await pool.query("DELETE FROM filehub.users WHERE id=ANY($1::text[])", [
      createdUsers,
    ]);
    createdUsers.length = 0;
  } finally {
    await pool.end();
    s3.destroy();
  }
}
