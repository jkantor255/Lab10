import "dotenv/config";
import { createReadStream, existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";

const inputArgument = process.argv[2];
const confirmed = process.argv.includes("--confirm");
if (!inputArgument) {
  console.error("Usage: npm run db:restore -- <backup.dump> --confirm");
  process.exit(1);
}
if (!confirmed) {
  console.error("Restore requires the --confirm flag.");
  process.exit(1);
}

const inputPath = resolve(process.cwd(), inputArgument);
if (!existsSync(inputPath) || !statSync(inputPath).isFile()) {
  console.error(`Backup file not found: ${inputPath}`);
  process.exit(1);
}

const database = process.env.POSTGRES_DB ?? "shop";
const user = process.env.POSTGRES_USER ?? "shop";
const restore = spawn(
  "docker",
  [
    "compose",
    "exec",
    "-T",
    "postgres",
    "pg_restore",
    "-U",
    user,
    "-d",
    database,
    "--clean",
    "--if-exists",
    "--no-owner",
    "--no-acl",
  ],
  { stdio: ["pipe", "pipe", "pipe"] },
);

createReadStream(inputPath).pipe(restore.stdin);

let errorOutput = "";
restore.stderr.on("data", (chunk: Buffer) => {
  errorOutput += chunk.toString("utf8");
});
restore.stdout.on("data", (chunk: Buffer) => {
  process.stdout.write(chunk);
});

restore.on("error", (error) => {
  console.error(error);
  process.exitCode = 1;
});

restore.on("close", (code) => {
  if (code !== 0) {
    console.error(errorOutput.trim() || "Database restore failed.");
    process.exitCode = code ?? 1;
    return;
  }
  console.log(`Restore completed: ${inputPath}`);
});
