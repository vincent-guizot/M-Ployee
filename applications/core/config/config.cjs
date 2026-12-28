const path = require("node:path");
const fs = require("node:fs");
const dotenv = require("dotenv");

function loadDotenvFiles() {
  const root = path.resolve(__dirname, "..");
  const mode = process.env.NODE_ENV || "development";
  for (const name of [".env.local", `.env.${mode}`, ".env"]) {
    const file = path.join(root, name);
    if (fs.existsSync(file)) {
      dotenv.config({ path: file, quiet: true });
    }
  }
}

loadDotenvFiles();

function resolveConfig(
  cli = false,
  targetEnv = process.env.NODE_ENV || "development",
) {
  const env = process.env;
  const test = targetEnv === "test" || env.NODE_ENV === "test";
  // Tests always use an isolated local database, even when Neon is configured.
  const uri = !test && ((cli && env.DIRECT_URL) || env.DATABASE_URL);
  if (!test && env.DIRECT_URL && !env.DATABASE_URL) {
    throw new Error("DATABASE_URL must be set when DIRECT_URL is provided.");
  }
  const url = uri ? new URL(uri) : null;
  if (url && !["postgresql:", "postgres:"].includes(url.protocol)) {
    throw new Error("DATABASE_URL must use postgresql:// or postgres:// protocol.");
  }
  const host = test
    ? "localhost"
    : url
      ? url.hostname
      : env.DB_HOST || "localhost";
  const local = ["localhost", "127.0.0.1", "::1"].includes(host);
  const port = Number(url ? url.port || 1000 : env.DB_PORT || 1000);
  const database = test
    ? "mployee_test"
    : url
      ? decodeURIComponent(url.pathname.slice(1))
      : env.DB_NAME;
  const username = url ? decodeURIComponent(url.username) : env.DB_USER;
  const password = url ? decodeURIComponent(url.password) : env.DB_PASSWORD;

  if (!username || !database || !password || !host) {
    throw new Error(
      "Incomplete PostgreSQL configuration in applications/core/.env",
    );
  }
  if (targetEnv === "production" && password === "mployee_dev_local") {
    throw new Error(
      "Change local database password before running in production.",
    );
  }

  return {
    dialect: "postgres",
    host,
    port,
    database,
    username,
    password,
    logging: false,
    pool: {
      max: Number(env.DB_POOL_MAX || 5),
      min: 0,
      acquire: 20000,
      idle: 10000,
    },
    dialectOptions: local
      ? {}
      : { ssl: { require: true, rejectUnauthorized: false } },
    seederStorage: "none",
    migrationStorage: "sequelize",
  };
}

module.exports = {
  resolveConfig,
  get development() {
    return resolveConfig(true, "development");
  },
  get test() {
    return resolveConfig(true, "test");
  },
  get production() {
    return resolveConfig(true, "production");
  },
};
