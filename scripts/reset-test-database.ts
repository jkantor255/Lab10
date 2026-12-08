import "dotenv/config";
import { spawnSync } from "node:child_process";
import { Pool } from "pg";
import { getLocalTestDatabaseUrl } from "./test-database-url";

const connectionString = getLocalTestDatabaseUrl();
const pool = new Pool({ connectionString, max: 1 });

async function main() {
  await pool.query("DROP SCHEMA IF EXISTS public CASCADE");
  await pool.query("CREATE SCHEMA public");
  await pool.end();

  const npxCommand = process.platform === "win32" ? "npx.cmd" : "npx";
  const migration = spawnSync(npxCommand, ["prisma", "migrate", "deploy"], {
    cwd: process.cwd(),
    env: { ...process.env, DATABASE_URL: connectionString },
    shell: process.platform === "win32",
    stdio: "inherit",
  });

  if (migration.status !== 0) {
    process.exit(migration.status ?? 1);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
