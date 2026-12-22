import { query } from "@/lib/server/db";
import { fileDto, usedBytes } from "@/lib/server/files";
import { json } from "@/lib/server/http";
import type { User } from "@/lib/types";

export async function getWorkspace(user: User) {
  const [files, folders, activities, used] = await Promise.all([
    query(
      `SELECT f.*,u.name AS owner_name,g.permission, (EXISTS(SELECT 1 FROM filehub.shares s WHERE s.file_id=f.id AND s.expires>$3) OR EXISTS(SELECT 1 FROM filehub.grants WHERE file_id=f.id)) AS shared FROM filehub.files f JOIN filehub.users u ON u.id=f.user_id LEFT JOIN filehub.grants g ON g.file_id=f.id AND g.email=$2 WHERE f.user_id=$1 OR (g.email=$2 AND NOT f.deleted) ORDER BY f.created DESC LIMIT 1000`,
      [user.id, user.email, Date.now()],
    ),
    query(
      "SELECT d.*,COUNT(f.id)::int AS count,COALESCE(SUM(f.size),0) AS size FROM filehub.folders d LEFT JOIN filehub.files f ON f.folder=d.id AND NOT f.deleted WHERE d.user_id=$1 GROUP BY d.id ORDER BY d.name",
      [user.id],
    ),
    query(
      "SELECT id,action,name,created FROM filehub.activity WHERE user_id=$1 ORDER BY created DESC LIMIT 20",
      [user.id],
    ),
    usedBytes(user.id),
  ]);
  return json({
    user,
    files: files.map((f) => fileDto(f, user)),
    folders: folders.map((f) => ({ ...f, size: Number(f.size) })),
    activity: activities,
    used,
    storage: "s3",
  });
}
