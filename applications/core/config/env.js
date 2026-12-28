const path = require("node:path");
require("dotenv").config({
  path: path.resolve(__dirname, "../.env"),
  quiet: true,
});
const env = process.env;
function options(cli = false) {
  const test = env.NODE_ENV === "test";
  // Tests always use an isolated local database, even when Neon is configured.
  const uri = !test && ((cli && env.DIRECT_URL) || env.DATABASE_URL);
  if (!test && env.DIRECT_URL && !env.DATABASE_URL)
    throw Error("Isi DATABASE_URL jika DIRECT_URL digunakan.");
  const url = uri ? new URL(uri) : null;
  if (url && !["postgresql:", "postgres:"].includes(url.protocol))
    throw Error("Gunakan URL PostgreSQL.");
  const host = test ? "127.0.0.1" : url?.hostname || env.DB_HOST;
  const local = ["localhost", "127.0.0.1", "::1"].includes(host);
  const config = {
    dialect: "postgres",
    host,
    port: Number(url ? url.port || 5432 : env.DB_PORT || 5432),
    database: test
      ? "mployee_test"
      : url
        ? decodeURIComponent(url.pathname.slice(1))
        : env.DB_NAME,
    username: url ? decodeURIComponent(url.username) : env.DB_USER,
    password: url ? decodeURIComponent(url.password) : env.DB_PASSWORD,
    logging: false,
    pool: {
      max: Number(env.DB_POOL_MAX || 5),
      min: 0,
      acquire: 20000,
      idle: 10000,
    },
    dialectOptions: local ? {} : { ssl: { rejectUnauthorized: true } },
    seederStorage: "sequelize",
    migrationStorage: "sequelize",
  };
  if (!config.username || !config.database || !config.password || !host)
    throw Error("Lengkapi konfigurasi PostgreSQL pada applications/core/.env");
  if (env.NODE_ENV === "production" && config.password === "mployee_dev_local")
    throw Error("Ganti kata sandi database lokal sebelum produksi.");
  return config;
}
module.exports = options;
