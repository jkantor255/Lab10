import "dotenv/config";
import { createWriteStream, existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { spawn } from "node:child_process";

const database = process.env.POSTGRES_DB ?? "shop";
const user = process.env.POSTGRES_USER ?? "shop";
const outputDirectory = resolve(process.cwd(), "backups");
mkdirSync(outputDirectory, { recursive: true });

const timestamp = new Date().toISOString().replace(/[:.]/g, "-");
const outputPath = resolve(outputDirectory, `${database}-${timestamp}.dump`);

const dump = spawn(
  "docker",
  [
    "compose",
    "exec",
    "-T",
    "postgres",
    "pg_dump",
    "-U",
    user,
    "-d",
    database,
    "--format=custom",
    "--no-owner",
    "--no-acl",
  ],
  { stdio: ["ignore", "pipe", "pipe"] },
);

const output = createWriteStream(outputPath);
dump.stdout.pipe(output);

let errorOutput = "";
dump.stderr.on("data", (chunk: Buffer) => {
  errorOutput += chunk.toString("utf8");
});

dump.on("error", (error) => {
  output.close();
  console.error(error);
  process.exitCode = 1;
});

dump.on("close", (code) => {
  output.close();
  if (code !== 0) {
    console.error(errorOutput.trim() || "Database backup failed.");
    process.exitCode = code ?? 1;
    return;
  }
  if (!existsSync(outputPath)) {
    console.error("Backup file was not created.");
    process.exitCode = 1;
    return;
  }
  console.log(`Backup created: ${outputPath}`);
});
