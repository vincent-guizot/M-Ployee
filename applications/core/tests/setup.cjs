// The test database is always local, even if a Neon URL is present in .env.
process.env.NODE_ENV = "test";
const { Client } = require("pg");
const cfg = require("../config/env")();
async function prepare() {
  if (
    cfg.host !== "127.0.0.1" ||
    cfg.database !== "mployee_test" ||
    process.env.DB_NAME === cfg.database
  )
    throw Error("Konfigurasi database uji tidak valid.");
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
      "SELECT 1 FROM pg_database WHERE datname=$1",
      [cfg.database],
    );
    if (!result.rowCount) await client.query("CREATE DATABASE mployee_test");
  } finally {
    await client.end();
  }
}
prepare().catch((e) => {
  console.error(
    "Siapkan database lokal mployee_test dan hak akses pengujian.",
    e.code || e.message,
  );
  process.exitCode = 1;
});
