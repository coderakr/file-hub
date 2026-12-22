import {
  checkPassword,
  currentUser,
  hashPassword,
  logout,
  safeUser,
  setSession,
} from "@/lib/server/auth";
import { query } from "@/lib/server/db";
import { fail } from "@/lib/server/errors";
import { body, json } from "@/lib/server/http";
import { rateLimit } from "@/lib/server/rate-limit";
import { seedWorkspace } from "@/lib/server/seed";
import { validateEmail, validateName } from "@/lib/server/validation";
import { randomUUID } from "node:crypto";

export async function handleAuth(
  request: Request,
  id?: string,
): Promise<Response> {
  const method = request.method;
  if (method === "GET") return json({ user: await currentUser() });
  if (method !== "POST") fail(405, "Method not allowed.");
  if (id === "logout") {
    await logout();
    return json({ ok: true });
  }
  if (id === "guest") {
    const existing = await currentUser();
    if (existing) return json({ user: existing });
    // Guest workspaces are isolated by an HttpOnly session and bounded to 100 MB.
    await rateLimit(
      "guest:" +
        (request.headers.get("x-forwarded-for")?.split(",")[0] || "local"),
      50,
    );
    const userId = randomUUID();
    const [row] = await query(
      "INSERT INTO filehub.users (id,name,guest,quota) VALUES ($1,$2,true,$3) RETURNING *",
      [userId, "Alex Morgan", 100 * 1024 * 1024],
    );
    await seedWorkspace(userId);
    await setSession(userId);
    return json({ user: safeUser(row) });
  }
  const data = await body(request);
  const email = validateEmail(data.email);
  if (
    typeof data.password !== "string" ||
    data.password.length < 8 ||
    data.password.length > 128
  )
    fail(400, "Use a password between 8 and 128 characters.");
  await rateLimit("auth:" + email);
  const [existing] = await query("SELECT * FROM filehub.users WHERE email=$1", [
    email,
  ]);
  if (id === "login") {
    if (
      !existing?.password ||
      !(await checkPassword(data.password, existing.password))
    )
      fail(401, "Email or password is incorrect.");
    await setSession(existing.id);
    return json({ user: safeUser(existing) });
  }
  if (id === "register") {
    if (existing)
      fail(409, "An account with this email already exists. Sign in instead.");
    const name = validateName(data.name);
    const password = await hashPassword(data.password);
    const guest = await currentUser();
    const userId = guest?.guest ? guest.id : randomUUID();
    const [row] = guest?.guest
      ? await query(
          "UPDATE filehub.users SET name=$1,email=$2,password=$3,guest=false,quota=$4 WHERE id=$5 RETURNING *",
          [name, email, password, 10 * 1024 ** 3, userId],
        )
      : await query(
          "INSERT INTO filehub.users (id,name,email,password,guest,quota) VALUES ($1,$2,$3,$4,false,$5) RETURNING *",
          [userId, name, email, password, 10 * 1024 ** 3],
        );
    await setSession(userId);
    return json({ user: safeUser(row) });
  }
  fail(404, "Not found.");
}
