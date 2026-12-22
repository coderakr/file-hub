import type { User } from "@/lib/types";
import { storageQuota } from "@/lib/storage-policy";
import { cookies } from "next/headers";
import { createHash, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { query } from "./db";
import { fail } from "./errors";
export const token = () => randomBytes(32).toString("base64url");
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export function safeUser(row: Record<string, unknown>): User {
  return {
    id: String(row.id),
    name: String(row.name),
    email: row.email ? String(row.email) : null,
    guest: Boolean(row.guest),
    quota: storageQuota(Number(row.quota)),
  };
}
export async function currentUser(): Promise<User | null> {
  const cookie = (await cookies()).get("filehub_session")?.value;
  if (!cookie) return null;
  const [row] = await query(
    "SELECT u.id,u.name,u.email,u.guest,u.quota FROM filehub.users u JOIN filehub.sessions s ON s.user_id=u.id WHERE s.token=$1 AND s.expires>$2",
    [digest(cookie), Date.now()],
  );
  return row ? safeUser(row) : null;
}
export async function requireUser() {
  return (
    (await currentUser()) || fail(401, "Sign in to access your workspace.")
  );
}
export async function setSession(userId: string) {
  const jar = await cookies();
  const old = jar.get("filehub_session")?.value;
  if (old)
    await query("DELETE FROM filehub.sessions WHERE token=$1", [digest(old)]);
  const value = token();
  const ttl = 7 * 24 * 60 * 60;
  await query("INSERT INTO filehub.sessions VALUES ($1,$2,$3)", [
    digest(value),
    userId,
    Date.now() + ttl * 1000,
  ]);
  jar.set("filehub_session", value, {
    httpOnly: true,
    sameSite: "lax",
    secure:
      process.env.COOKIE_SECURE === "true" ||
      (process.env.NODE_ENV === "production" &&
        process.env.COOKIE_SECURE !== "false"),
    path: "/",
    maxAge: ttl,
  });
}
export async function logout() {
  const jar = await cookies();
  const value = jar.get("filehub_session")?.value;
  if (value)
    await query("DELETE FROM filehub.sessions WHERE token=$1", [digest(value)]);
  jar.delete("filehub_session");
}
const scryptAsync = promisify(scrypt);
export async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const key = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${salt}:${key.toString("hex")}`;
}
export async function checkPassword(password: string, saved: string) {
  const [salt, hex] = saved.split(":");
  const key = (await scryptAsync(password, salt, 64)) as Buffer;
  return timingSafeEqual(key, Buffer.from(hex, "hex"));
}
