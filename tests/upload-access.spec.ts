import { expect, test } from "@playwright/test";
import { Pool } from "pg";
import { cleanupTestUsers, createdUsers } from "./helpers";

test.afterAll(cleanupTestUsers);

test("guests cannot upload and legacy accounts cannot exceed 100 MB", async ({
  playwright,
}) => {
  const baseURL = process.env.TEST_BASE_URL || "http://localhost:3001";
  const visitor = await playwright.request.newContext({ baseURL });
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const quota = 100 * 1024 ** 2;
  const upload = { name: "test.txt", size: 12, mime: "text/plain" };
  try {
    for (const path of [
      "/api/uploads",
      "/api/uploads/old/parts/1/sign",
      "/api/uploads/old/complete",
    ])
      expect((await visitor.post(path, { data: upload })).status()).toBe(401);

    const guestResponse = await visitor.post("/api/auth/guest");
    expect(guestResponse.status()).toBe(200);
    const { user: guest } = await guestResponse.json();
    createdUsers.push(guest.id);
    const guestWorkspace = await (await visitor.get("/api/workspace")).json();
    expect(guestWorkspace.files).toHaveLength(0);
    expect(guestWorkspace.used).toBe(0);
    for (const path of [
      "/api/uploads",
      "/api/uploads/old/parts/1/sign",
      "/api/uploads/old/complete",
    ])
      expect((await visitor.post(path, { data: upload })).status()).toBe(403);
    expect(
      (
        await pool.query("SELECT id FROM filehub.uploads WHERE user_id=$1", [
          guest.id,
        ])
      ).rowCount,
    ).toBe(0);

    const registration = await visitor.post("/api/auth/register", {
      data: {
        name: "Upload policy",
        email: `policy-${Date.now()}@filehub.test`,
        password: "filehub-policy-password",
      },
    });
    expect(registration.status()).toBe(200);
    const { user } = await registration.json();
    expect(user.id).toBe(guest.id);
    expect(user.quota).toBe(quota);
    expect(
      Number(
        (
          await pool.query("SELECT quota FROM filehub.users WHERE id=$1", [
            user.id,
          ])
        ).rows[0].quota,
      ),
    ).toBe(quota);

    // A stale 10 GB database quota must not bypass the application cap.
    await pool.query("UPDATE filehub.users SET quota=$1 WHERE id=$2", [
      10 * 1024 ** 3,
      user.id,
    ]);
    expect(
      (await (await visitor.get("/api/workspace")).json()).user.quota,
    ).toBe(quota);
    const reserved = await visitor.post("/api/uploads", {
      data: { ...upload, size: 60 * 1024 ** 2 },
    });
    expect(reserved.status()).toBe(200);
    const { id } = await reserved.json();
    expect(
      (
        await visitor.post("/api/uploads", {
          data: { ...upload, size: 41 * 1024 ** 2 },
        })
      ).status(),
    ).toBe(413);

    // Older reservations above the new limit cannot receive URLs or complete.
    await pool.query("UPDATE filehub.uploads SET size=$1 WHERE id=$2", [
      quota + 1,
      id,
    ]);
    expect(
      (await visitor.post(`/api/uploads/${id}/parts/1/sign`)).status(),
    ).toBe(413);
    expect((await visitor.post(`/api/uploads/${id}/complete`)).status()).toBe(
      413,
    );
    await pool.query("UPDATE filehub.uploads SET size=12 WHERE id=$1", [id]);

    // Existing guest-owned reservations cannot continue after deployment.
    await pool.query("UPDATE filehub.users SET guest=true WHERE id=$1", [
      user.id,
    ]);
    expect(
      (await visitor.post(`/api/uploads/${id}/parts/1/sign`)).status(),
    ).toBe(403);
    expect((await visitor.post(`/api/uploads/${id}/complete`)).status()).toBe(
      403,
    );
    expect((await visitor.delete(`/api/uploads/${id}`)).status()).toBe(200);

    // Already stored files remain available, but trash still counts toward quota.
    await pool.query("UPDATE filehub.users SET guest=false WHERE id=$1", [
      user.id,
    ]);
    await pool.query(
      "INSERT INTO filehub.files (id,user_id,name,size,mime,category,object_key,deleted) VALUES ($1,$2,'legacy.txt',$3,'text/plain','Documents',$4,true)",
      [`legacy-${user.id}`, user.id, quota + 1, `${user.id}/legacy-test`],
    );
    const overLimit = await (await visitor.get("/api/workspace")).json();
    expect(overLimit.used).toBe(quota + 1);
    expect(overLimit.files).toHaveLength(1);
    expect(
      (await visitor.post("/api/uploads", { data: upload })).status(),
    ).toBe(413);
  } finally {
    await pool.end();
    await visitor.dispose();
  }
});
