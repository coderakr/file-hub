import type { FileItem, User } from "@/lib/types";
import { query } from "./db";
import { fail } from "./errors";
export async function usedBytes(id: string) {
  return Number(
    (
      await query(
        "SELECT COALESCE(SUM(size),0) AS total FROM filehub.files WHERE user_id=$1",
        [id],
      )
    )[0].total,
  );
}
export async function getFile(
  id: string,
  user: User,
  need: "read" | "edit" | "owner" = "read",
) {
  const [file] = await query(
    "SELECT f.*, u.name AS owner_name, g.permission FROM filehub.files f JOIN filehub.users u ON u.id=f.user_id LEFT JOIN filehub.grants g ON g.file_id=f.id AND g.email=$2 WHERE f.id=$1",
    [id, user.email],
  );
  if (!file) fail(404, "File not found.");
  if (file.user_id === user.id) return file;
  if (
    !file.permission ||
    file.deleted ||
    need === "owner" ||
    (need === "edit" && file.permission !== "editor")
  )
    fail(403, "You do not have permission to access this file.");
  return file;
}
export function fileDto(file: Record<string, unknown>, user: User): FileItem {
  return {
    id: String(file.id),
    name: String(file.name),
    size: Number(file.size),
    mime: String(file.mime),
    category: file.category as FileItem["category"],
    folder: file.folder ? String(file.folder) : null,
    starred: Boolean(file.starred),
    deleted: Boolean(file.deleted),
    created: new Date(file.created as string).toISOString(),
    owner: String(file.user_id),
    ownerName: String(file.owner_name || user.name),
    shared: Boolean(file.shared),
    permission:
      file.user_id === user.id
        ? "owner"
        : (file.permission as "editor" | "viewer"),
    sample: Boolean(file.sample),
  };
}
