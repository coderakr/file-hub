import nextEnv from "@next/env";
import pg from "pg";
import { S3Client } from "@aws-sdk/client-s3";
import { cleanupUploads } from "../lib/server/cleanup.mjs";
import { storageOptions } from "../lib/server/storage-options.mjs";

nextEnv.loadEnvConfig(process.cwd());
if (!process.env.DATABASE_URL || !process.env.S3_BUCKET)
  throw new Error("DATABASE_URL and S3_BUCKET are required.");
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const s3 = new S3Client(storageOptions());
try {
  const result = await cleanupUploads({
    pool,
    s3,
    bucket: process.env.S3_BUCKET,
  });
  console.log(
    `Released ${result.cleaned} uploads; ${result.failed} failed; ${result.remaining} remain.`,
  );
  if (result.failed) process.exitCode = 1;
} finally {
  await pool.end();
  s3.destroy();
}
