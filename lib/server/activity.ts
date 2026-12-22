import { randomUUID } from "node:crypto";
import { query } from "./db";
export async function logActivity(
  userId: string,
  action: string,
  name: string,
) {
  await query(
    "INSERT INTO filehub.activity (id,user_id,action,name) VALUES ($1,$2,$3,$4)",
    [randomUUID(), userId, action, name],
  );
}
