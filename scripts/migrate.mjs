import nextEnv from "@next/env";
const { loadEnvConfig } = nextEnv;
import pg from "pg";
import { readFile } from "node:fs/promises";
loadEnvConfig(process.cwd());
const client = new pg.Client({
  connectionString: process.env.DATABASE_URL_DIRECT || process.env.DATABASE_URL,
});
try {
  await client.connect();
  await client.query("BEGIN");
  await client.query(
    await readFile(new URL("../db/001-initial.sql", import.meta.url), "utf8"),
  );
  await client.query("COMMIT");
  console.log("Filehub schema migrated.");
} catch (error) {
  await client.query("ROLLBACK").catch(() => {});
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await client.end();
}
