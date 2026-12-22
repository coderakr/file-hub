import { Pool, type PoolClient, type QueryResultRow } from "pg";
import { fail } from "./errors";
const globalDb = globalThis as unknown as { filehubPool?: Pool };
export function pool() {
  if (!process.env.DATABASE_URL)
    fail(503, "Connect a Neon database to start your workspace.");
  return (globalDb.filehubPool ||= new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 5,
    connectionTimeoutMillis: 15000,
    idleTimeoutMillis: 30000,
  }));
}
export async function query<T extends QueryResultRow = QueryResultRow>(
  sql: string,
  values: unknown[] = [],
  client?: PoolClient,
): Promise<T[]> {
  return (await (client || pool()).query<T>(sql, values)).rows;
}
export async function transaction<T>(fn: (client: PoolClient) => Promise<T>) {
  const client = await pool().connect();
  try {
    await client.query("BEGIN");
    const result = await fn(client);
    await client.query("COMMIT");
    return result;
  } catch (e) {
    await client.query("ROLLBACK");
    throw e;
  } finally {
    client.release();
  }
}
