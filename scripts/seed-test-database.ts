import "dotenv/config";
import { spawnSync } from "node:child_process";
import { getLocalTestDatabaseUrl } from "./test-database-url";

const connectionString = getLocalTestDatabaseUrl();
const npxCommand = process.platform === "win32" ? "npx.cmd" : "npx";
const seed = spawnSync(npxCommand, ["prisma", "db", "seed"], {
  cwd: process.cwd(),
  env: { ...process.env, DATABASE_URL: connectionString },
  shell: process.platform === "win32",
  stdio: "inherit",
});

if (seed.status !== 0) {
  process.exit(seed.status ?? 1);
}
