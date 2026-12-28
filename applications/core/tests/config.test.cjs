const test = require("node:test");
const assert = require("node:assert/strict");
const config = require("../config/env");
test("Konfigurasi Neon menggunakan koneksi langsung untuk CLI dan memverifikasi TLS", () => {
  process.env.NODE_ENV = "development";
  process.env.DATABASE_URL =
    "postgresql://example:example%21@pool.example.invalid/neondb?sslmode=require";
  process.env.DIRECT_URL =
    "postgresql://example:example%21@direct.example.invalid/neondb?sslmode=require";
  const app = config(),
    cli = config(true);
  assert.equal(app.host, "pool.example.invalid");
  assert.equal(cli.host, "direct.example.invalid");
  assert.equal(app.password, "example!");
  assert.equal(app.database, "neondb");
  assert.equal(app.dialectOptions.ssl.rejectUnauthorized, true);
  process.env.NODE_ENV = "test";
  assert.equal(config().database, "mployee_test");
  assert.equal(config().host, "127.0.0.1");
});
