import { logActivity } from "@/lib/server/activity";
import { token } from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { fail } from "@/lib/server/errors";
import { getFile } from "@/lib/server/files";
import { body, json } from "@/lib/server/http";
import { deleteObject, signedDownload } from "@/lib/server/storage";
import { validateEmail, validateName } from "@/lib/server/validation";
import type { User } from "@/lib/types";

export async function handleFile(
  request: Request,
  user: User,
  id: string,
  action?: string,
): Promise<Response> {
  const method = request.method;
  const file = await getFile(
    id,
    user,
    method === "PATCH"
      ? "edit"
      : method === "DELETE" || action === "share" || action === "permissions"
        ? "owner"
        : "read",
  );
  if (action === "download" && method === "GET") {
    if (file.deleted) fail(404, "Restore this file before downloading.");
    return json({ url: await signedDownload(file.object_key, file.name) });
  }
  if (action === "share") {
    if (file.deleted) fail(400, "Restore this file before sharing.");
    if (method === "POST") {
      const data = await body(request);
      const hours = Number(data.hours);
      if (![1, 24, 168].includes(hours))
        fail(400, "Choose a valid expiration.");
      const share = token();
      await query("INSERT INTO filehub.shares VALUES ($1,$2,$3)", [
        share,
        id,
        Date.now() + hours * 3600000,
      ]);
      await logActivity(user.id, "shared", file.name);
      return json({
        url: `${process.env.APP_ORIGIN || new URL(request.url).origin}/share/${share}`,
      });
    }
    if (method === "DELETE") {
      await query("DELETE FROM filehub.shares WHERE file_id=$1", [id]);
      return json({ ok: true });
    }
  }
  if (action === "permissions") {
    if (method === "GET")
      return json({
        grants: await query(
          "SELECT email,permission FROM filehub.grants WHERE file_id=$1",
          [id],
        ),
      });
    const data = await body(request);
    const email = validateEmail(data.email);
    if (method === "DELETE") {
      await query("DELETE FROM filehub.grants WHERE file_id=$1 AND email=$2", [
        id,
        email,
      ]);
      return json({ ok: true });
    }
    if (method === "POST") {
      if (user.guest)
        fail(403, "Create an account before inviting collaborators.");
      if (email === user.email) fail(400, "You already own this file.");
      if (
        typeof data.permission !== "string" ||
        !["viewer", "editor"].includes(data.permission)
      )
        fail(400, "Choose viewer or editor access.");
      if (
        !(await query("SELECT id FROM filehub.users WHERE email=$1", [email]))
          .length
      )
        fail(400, "Ask your collaborator to create a Filehub account first.");
      await query(
        "INSERT INTO filehub.grants VALUES ($1,$2,$3) ON CONFLICT(file_id,email) DO UPDATE SET permission=EXCLUDED.permission",
        [id, email, data.permission],
      );
      await logActivity(user.id, "shared", file.name);
      return json({ ok: true });
    }
  }
  if (method === "PATCH" && !action) {
    const data = await body(request);
    if (
      (data.starred !== undefined ||
        data.deleted !== undefined ||
        data.folder !== undefined) &&
      file.user_id !== user.id
    )
      fail(403, "Only the owner can organize this file.");
    if (data.name !== undefined) {
      const name = validateName(data.name);
      await query("UPDATE filehub.files SET name=$1 WHERE id=$2", [name, id]);
      await logActivity(user.id, "renamed", name);
    }
    if (
      data.starred !== undefined ||
      data.deleted !== undefined ||
      data.folder !== undefined
    ) {
      if (file.user_id !== user.id)
        fail(403, "Only the owner can organize this file.");
      if (typeof data.starred === "boolean")
        await query("UPDATE filehub.files SET starred=$1 WHERE id=$2", [
          data.starred,
          id,
        ]);
      if (typeof data.deleted === "boolean") {
        await query("UPDATE filehub.files SET deleted=$1 WHERE id=$2", [
          data.deleted,
          id,
        ]);
        if (data.deleted)
          await query("DELETE FROM filehub.shares WHERE file_id=$1", [id]);
        await logActivity(
          user.id,
          data.deleted ? "trashed" : "restored",
          file.name,
        );
      }
      if (data.folder !== undefined) {
        if (
          data.folder !== null &&
          !(
            await query(
              "SELECT id FROM filehub.folders WHERE id=$1 AND user_id=$2",
              [data.folder, user.id],
            )
          ).length
        )
          fail(400, "Folder not found.");
        await query("UPDATE filehub.files SET folder=$1 WHERE id=$2", [
          data.folder,
          id,
        ]);
      }
    }
    return json({ ok: true });
  }
  if (method === "DELETE" && !action) {
    if (!file.deleted) fail(400, "Move the file to trash first.");
    await deleteObject(file.object_key);
    await query("DELETE FROM filehub.files WHERE id=$1", [id]);
    return json({ ok: true });
  }

  return fail(405, "Method not allowed.");
}
