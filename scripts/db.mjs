import { spawnSync } from "node:child_process";
import path from "node:path";
import process from "node:process";

const command = process.argv[2];

if (!["start", "stop", "status"].includes(command)) {
  console.error("Usage: node scripts/db.mjs <start|stop|status>");
  process.exit(1);
}

const dataRoot = process.env.LOCALAPPDATA
  ? path.join(process.env.LOCALAPPDATA, "surgeon-website")
  : undefined;
const pgBin =
  process.env.SURGEON_PGBIN ??
  (dataRoot && path.join(dataRoot, "postgresql-16.16", "pgsql", "bin"));
const pgData =
  process.env.SURGEON_PGDATA ?? (dataRoot && path.join(dataRoot, "postgres-data-standalone"));
const pgLog =
  process.env.SURGEON_PGLOG ?? (pgData && path.join(path.dirname(pgData), "postgres-standalone.log"));

if (!pgBin || !pgData || !pgLog) {
  console.error(
    "Set SURGEON_PGBIN, SURGEON_PGDATA, and optionally SURGEON_PGLOG to manage a local PostgreSQL cluster.",
  );
  process.exit(1);
}

const executable = path.join(pgBin, process.platform === "win32" ? "pg_ctl.exe" : "pg_ctl");
const normalizedPgData = pgData.replaceAll("\\", "/");
const normalizedPgLog = pgLog.replaceAll("\\", "/");
const args = ["-D", normalizedPgData];

if (command === "start") {
  args.push("-l", normalizedPgLog, "-o", "-p 5432", "-w", "start");
} else if (command === "stop") {
  args.push("-m", "fast", "-w", "stop");
} else {
  args.push("status");
}

const result = spawnSync(executable, args, { stdio: "inherit" });

if (result.error) {
  throw result.error;
}

process.exit(result.status ?? 1);
