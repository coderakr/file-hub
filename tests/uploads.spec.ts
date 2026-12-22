import { test, expect } from "@playwright/test";
import { Pool } from "pg";
import {
  S3Client,
  ListPartsCommand,
  CompleteMultipartUploadCommand,
} from "@aws-sdk/client-s3";
import { storageOptions } from "../lib/server/storage-options.mjs";
import { cleanupUploads } from "../lib/server/cleanup.mjs";
import { cleanupTestUsers, createdUsers } from "./helpers";

test.afterAll(cleanupTestUsers);

test("direct uploads enforce ownership, part sizes, quota reservations, retries and cancellation", async ({
  playwright,
}) => {
  const baseURL = process.env.TEST_BASE_URL || "http://localhost:3001";
  const owner = await playwright.request.newContext({ baseURL });
  const stranger = await playwright.request.newContext({ baseURL });
  const anonymous = await playwright.request.newContext({ baseURL });
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const s3 = new S3Client(storageOptions());
  try {
    for (const [index, request] of [owner, stranger].entries()) {
      const response = await request.post("/api/auth/register", {
        data: {
          name: "Upload regression",
          email: `uploads-${Date.now()}-${index}@filehub.test`,
          password: "test-password-filehub-42",
        },
      });
      expect(response.status()).toBe(200);
      createdUsers.push((await response.json()).user.id);
    }
    const userId = (await (await owner.get("/api/workspace")).json()).user.id;
    await pool.query("UPDATE filehub.users SET quota=20 WHERE id=$1", [userId]);
    const attempts = await Promise.all(
      [1, 2].map(() =>
        owner.post("/api/uploads", {
          data: { name: "reservation.txt", size: 12, mime: "text/plain" },
        }),
      ),
    );
    expect(attempts.map((response) => response.status()).sort()).toEqual([
      200, 413,
    ]);
    const { id } = await attempts.find((response) => response.ok())!.json();
    const sign = `/api/uploads/${id}/parts/1/sign`;
    expect((await anonymous.post(sign)).status()).toBe(401);
    expect((await stranger.post(sign)).status()).toBe(404);
    expect(
      (
        await owner.post(sign, {
          headers: { Origin: "https://untrusted.invalid" },
        })
      ).status(),
    ).toBe(403);
    for (const part of [0, 2, "NaN", 1.5])
      expect(
        (await owner.post(`/api/uploads/${id}/parts/${part}/sign`)).status(),
      ).toBe(400);
    expect((await owner.post(`/api/uploads/${id}/complete`)).status()).toBe(
      400,
    );
    const { url } = await (await owner.post(sign)).json();
    expect(new URL(url).searchParams.get("X-Amz-SignedHeaders")).toContain(
      "content-length",
    );
    expect(new URL(url).searchParams.get("X-Amz-Expires")).toBe("300");
    // A signed part cannot be used to exceed its reserved size.
    expect((await anonymous.put(url, { data: Buffer.alloc(13) })).ok()).toBe(
      false,
    );
    const bytes = Buffer.from("hello world!");
    expect((await anonymous.put(url, { data: bytes })).status()).toBe(200);
    expect((await stranger.post(`/api/uploads/${id}/complete`)).status()).toBe(
      404,
    );
    const completions = await Promise.all(
      [1, 2].map(() => owner.post(`/api/uploads/${id}/complete`)),
    );
    expect(completions.map((response) => response.status())).toEqual([
      200, 200,
    ]);
    const workspace = await (await owner.get("/api/workspace")).json();
    expect(workspace.used).toBe(12);
    expect(
      workspace.files.filter((file: { id: string }) => file.id === id),
    ).toHaveLength(1);
    // A late cancellation cannot delete an already-completed file.
    expect((await owner.delete(`/api/uploads/${id}`)).status()).toBe(200);
    const download = await (
      await owner.get(`/api/files/${id}/download`)
    ).json();
    expect(await (await anonymous.get(download.url)).body()).toEqual(bytes);
    const abandoned = await (
      await owner.post("/api/uploads", {
        data: { name: "cancel.txt", size: 8 },
      })
    ).json();
    expect(
      (
        await owner.post("/api/uploads", {
          data: { name: "full.txt", size: 1 },
        })
      ).status(),
    ).toBe(413);
    for (let retry = 0; retry < 2; retry++)
      expect(
        (await owner.delete(`/api/uploads/${abandoned.id}`)).status(),
      ).toBe(200);
    expect(
      (await owner.post(`/api/uploads/${abandoned.id}/parts/1/sign`)).status(),
    ).toBe(404);
    const expired = await (
      await owner.post("/api/uploads", {
        data: { name: "expired.txt", size: 8 },
      })
    ).json();
    await pool.query("UPDATE filehub.uploads SET created=$1 WHERE id=$2", [
      Date.now() - 25 * 3600_000,
      expired.id,
    ]);
    expect(
      (await owner.post(`/api/uploads/${expired.id}/parts/1/sign`)).status(),
    ).toBe(410);
    expect(
      (await owner.post(`/api/uploads/${expired.id}/complete`)).status(),
    ).toBe(410);
    expect((await owner.get("/api/cron/cleanup")).status()).toBe(401);
    expect(
      (
        await owner.get("/api/cron/cleanup", {
          headers: { Authorization: "Bearer incorrect" },
        })
      ).status(),
    ).toBe(401);
    const cleaned = await cleanupUploads({
      pool,
      s3,
      bucket: process.env.S3_BUCKET!,
    });
    expect(cleaned.failed).toBe(0);
    expect(cleaned.cleaned).toBeGreaterThanOrEqual(1);
    expect(
      (await owner.post(`/api/uploads/${expired.id}/parts/1/sign`)).status(),
    ).toBe(404);

    // Simulate S3 completing successfully just before the database commit is lost.
    const recovery = await (
      await owner.post("/api/uploads", {
        data: { name: "recover.txt", size: 8 },
      })
    ).json();
    const signed = await (
      await owner.post(`/api/uploads/${recovery.id}/parts/1/sign`)
    ).json();
    expect(
      (
        await anonymous.put(signed.url, { data: Buffer.from("recovery") })
      ).status(),
    ).toBe(200);
    const {
      rows: [reserved],
    } = await pool.query("SELECT * FROM filehub.uploads WHERE id=$1", [
      recovery.id,
    ]);
    const remote = {
      Bucket: process.env.S3_BUCKET,
      Key: reserved.object_key,
      UploadId: reserved.upload_id,
    };
    const parts = await s3.send(new ListPartsCommand(remote));
    await s3.send(
      new CompleteMultipartUploadCommand({
        ...remote,
        MultipartUpload: {
          Parts: parts.Parts?.map(({ PartNumber, ETag }) => ({
            PartNumber,
            ETag,
          })),
        },
      }),
    );
    expect(
      (await owner.post(`/api/uploads/${recovery.id}/complete`)).status(),
    ).toBe(200);
    const recovered = await (await owner.get("/api/workspace")).json();
    expect(recovered.used).toBe(20);
    expect(
      recovered.files.some((file: { id: string }) => file.id === recovery.id),
    ).toBe(true);
  } finally {
    s3.destroy();
    await pool.end();
    await Promise.all([
      owner.dispose(),
      stranger.dispose(),
      anonymous.dispose(),
    ]);
  }
});
