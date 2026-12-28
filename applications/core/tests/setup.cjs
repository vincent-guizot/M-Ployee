// The test database is always local, even if a Neon URL is present in .env.
process.env.NODE_ENV = "test";
const { Client } = require("pg");
const { resolveConfig } = require("../config/config.cjs");
const cfg = resolveConfig(true, "test");

async function prepare() {
  if (
    !["127.0.0.1", "localhost"].includes(cfg.host) ||
    cfg.database !== "mployee_test" ||
    process.env.DB_NAME === cfg.database
  ) {
    throw new Error("Invalid test database configuration.");
  }
  const client = new Client({
    host: cfg.host,
    port: cfg.port,
    user: cfg.username,
    password: cfg.password,
    database: "postgres",
  });
  await client.connect();
  try {
    const result = await client.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [cfg.database],
    );
    if (!result.rowCount) {
      await client.query("CREATE DATABASE mployee_test");
    }
  } finally {
    await client.end();
  }
}

prepare().catch((e) => {
  console.error(
    "Prepare local database mployee_test on localhost:1000 and test privileges first.",
    e.code || e.message,
  );
  process.exitCode = 1;
});
