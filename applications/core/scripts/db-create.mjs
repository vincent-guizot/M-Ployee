import { createRequire } from "node:module";
import pg from "pg";

const require = createRequire(import.meta.url);
const { resolveConfig } = require("../config/config.cjs");

async function main() {
  if (process.env.SKIP_DB_CREATE === "true") {
    console.log("Skipping db:create because SKIP_DB_CREATE=true.");
    return;
  }
  const url = process.env.DIRECT_URL || process.env.DATABASE_URL || "";
  if (url.includes(".neon.tech")) {
    console.log("Skipping db:create on Neon PostgreSQL (*.neon.tech).");
    return;
  }
  const cfg = resolveConfig(true);
  if (!["127.0.0.1", "localhost", "::1"].includes(cfg.host)) {
    console.log(`Skipping db:create for non-local host (${cfg.host}).`);
    return;
  }
  if (!/^[a-zA-Z0-9_]+$/.test(cfg.database)) {
    throw new Error(`Unsafe database identifier: ${cfg.database}`);
  }
  const client = new pg.Client({
    host: cfg.host,
    port: cfg.port,
    user: cfg.username,
    password: cfg.password,
    database: "postgres",
  });
  await client.connect();
  try {
    const existing = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [cfg.database],
    );
    if (!existing.rowCount) {
      await client.query(`CREATE DATABASE "${cfg.database}"`);
      console.log(`Created database "${cfg.database}".`);
    } else {
      console.log(`Database "${cfg.database}" already exists.`);
    }
  } finally {
    await client.end();
  }
}

main().catch((err) => {
  console.error("db:create failed:", err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
