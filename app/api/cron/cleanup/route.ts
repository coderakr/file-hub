import { cleanupUploads } from "@/lib/server/cleanup.mjs";
import { pool } from "@/lib/server/db";
import { apiRoute, json } from "@/lib/server/http";
import { bucket, s3 } from "@/lib/server/storage";

export const maxDuration = 60;
export const GET = apiRoute(async (request) => {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`)
    return json({ error: "Unauthorized." }, 401);
  const result = await cleanupUploads({
    pool: pool(),
    s3: s3(),
    bucket: bucket(),
  });
  return json(result, result.failed ? 500 : 200);
});
