import {
  AbortMultipartUploadCommand,
  DeleteObjectCommand,
} from "@aws-sdk/client-s3";

/**
 * One implementation for the CLI and the authenticated Vercel cron route.
 * Row locks coordinate with completion/cancellation; SKIP LOCKED permits retries.
 * @param {{ pool: import('pg').Pool, s3: import('@aws-sdk/client-s3').S3Client, bucket: string }} dependencies
 */
export async function cleanupUploads({ pool, s3, bucket }) {
  const now = Date.now();
  const cutoff = now - 24 * 3600_000;
  const deadline = now + 45_000;
  const { rows } = await pool.query(
    "SELECT id FROM filehub.uploads WHERE created < $1 ORDER BY created LIMIT 100",
    [cutoff],
  );
  let cleaned = 0;
  let failed = 0;
  for (const { id } of rows) {
    if (Date.now() >= deadline) break;
    const client = await pool.connect();
    try {
      await client.query("BEGIN");
      const {
        rows: [upload],
      } = await client.query(
        "SELECT * FROM filehub.uploads WHERE id=$1 AND created < $2 FOR UPDATE SKIP LOCKED",
        [id, cutoff],
      );
      if (upload) {
        if (upload.upload_id) {
          try {
            await s3.send(
              new AbortMultipartUploadCommand({
                Bucket: bucket,
                Key: upload.object_key,
                UploadId: upload.upload_id,
              }),
            );
          } catch (error) {
            if (error.name !== "NoSuchUpload") throw error;
          }
        }
        // A previous completion could have reached storage but not committed its metadata.
        await s3.send(
          new DeleteObjectCommand({ Bucket: bucket, Key: upload.object_key }),
        );
        await client.query("DELETE FROM filehub.uploads WHERE id=$1", [id]);
      }
      await client.query("COMMIT");
      if (upload) cleaned++;
    } catch (error) {
      await client.query("ROLLBACK");
      failed++;
      console.error("Upload cleanup failed:", error.name);
    } finally {
      client.release();
    }
  }
  await pool.query("DELETE FROM filehub.sessions WHERE expires < $1", [now]);
  await pool.query("DELETE FROM filehub.rate_limits WHERE reset < $1", [now]);
  await pool.query("DELETE FROM filehub.shares WHERE expires < $1", [now]);
  const {
    rows: [remaining],
  } = await pool.query(
    "SELECT COUNT(*)::int AS count FROM filehub.uploads WHERE created < $1",
    [cutoff],
  );
  return { cleaned, failed, remaining: remaining.count };
}
