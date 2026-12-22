import { query } from "./db";
import { fail } from "./errors";
export async function rateLimit(key: string, max = 20) {
  const now = Date.now();
  const [row] = await query(
    "INSERT INTO filehub.rate_limits (key, attempts, reset) VALUES ($1,1,$2) ON CONFLICT(key) DO UPDATE SET attempts=CASE WHEN filehub.rate_limits.reset < $3 THEN 1 ELSE filehub.rate_limits.attempts+1 END, reset=CASE WHEN filehub.rate_limits.reset < $3 THEN $2 ELSE filehub.rate_limits.reset END RETURNING attempts",
    [key, now + 15 * 60_000, now],
  );
  if (Number(row.attempts) > max)
    fail(429, "Too many attempts. Please try again in 15 minutes.");
}
