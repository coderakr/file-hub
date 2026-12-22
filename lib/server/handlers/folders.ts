import { logActivity } from "@/lib/server/activity";
import { query } from "@/lib/server/db";
import { body, json } from "@/lib/server/http";
import { validateName } from "@/lib/server/validation";
import type { User } from "@/lib/types";
import { randomUUID } from "node:crypto";

export async function createFolder(request: Request, user: User) {
  const data = await body(request);
  const name = validateName(data.name);
  const color =
    typeof data.color === "string" &&
    ["green", "blue", "purple", "orange"].includes(data.color)
      ? data.color
      : "green";
  const folderId = randomUUID();
  await query("INSERT INTO filehub.folders VALUES ($1,$2,$3,$4)", [
    folderId,
    user.id,
    name,
    color,
  ]);
  await logActivity(user.id, "created", name);
  return json({ id: folderId });
}
