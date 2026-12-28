import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { test } from "node:test";
import { maskEmail, maskName, slugify, toIsoUtc } from "../src/helpers/index.js";

const require = createRequire(import.meta.url);
const { resolveConfig } = require("../config/config.cjs") as {
  resolveConfig: (
    cli?: boolean,
    targetEnv?: string,
  ) => {
    host: string;
    port: number;
    database: string;
    password: string;
    seederStorage: string;
    dialectOptions: { ssl?: { require?: boolean; rejectUnauthorized?: boolean } };
  };
};
const passwords = require("../config/password.cjs") as {
  hash: (pwd: string) => Promise<string>;
  verify: (pwd: string, hash: string | null) => Promise<boolean>;
};

test("Neon config uses DIRECT_URL for CLI, SSL for remote hosts, and isolates test DB on localhost:1000", () => {
  const prevNodeEnv = process.env.NODE_ENV;
  const prevDbUrl = process.env.DATABASE_URL;
  const prevDirectUrl = process.env.DIRECT_URL;
  try {
    process.env.NODE_ENV = "development";
    process.env.DATABASE_URL =
      "postgresql://example:example%21@pool.neon.tech/neondb?sslmode=require";
    process.env.DIRECT_URL =
      "postgresql://example:example%21@direct.neon.tech/neondb?sslmode=require";

    const runtimeCfg = resolveConfig(false, "development");
    const cliCfg = resolveConfig(true, "development");

    assert.equal(runtimeCfg.host, "pool.neon.tech");
    assert.equal(cliCfg.host, "direct.neon.tech");
    assert.equal(runtimeCfg.password, "example!");
    assert.equal(runtimeCfg.database, "neondb");
    assert.equal(runtimeCfg.seederStorage, "none");
    assert.equal(runtimeCfg.dialectOptions.ssl?.require, true);

    process.env.NODE_ENV = "test";
    const testCfg = resolveConfig(false, "test");
    assert.equal(testCfg.database, "mployee_test");
    assert.equal(testCfg.host, "localhost");
    assert.equal(testCfg.port, 1000);
  } finally {
    process.env.NODE_ENV = prevNodeEnv;
    if (prevDbUrl === undefined) delete process.env.DATABASE_URL;
    else process.env.DATABASE_URL = prevDbUrl;
    if (prevDirectUrl === undefined) delete process.env.DIRECT_URL;
    else process.env.DIRECT_URL = prevDirectUrl;
  }
});

test("bcryptjs hashing and pure helpers comply with contract conventions", async () => {
  const hashed = await passwords.hash("123");
  assert.ok(hashed.startsWith("$2"));
  assert.equal(await passwords.verify("123", hashed), true);
  assert.equal(await passwords.verify("wrong-password", hashed), false);
  assert.equal(await passwords.verify("123", "legacy:hex"), false);

  assert.equal(maskName("Nadya Putri"), "Nadya P.");
  assert.equal(maskName("Vincent"), "Vincent");
  assert.equal(maskEmail("nadya.putri@mployee.com"), "n***@mployee.com");
  assert.equal(slugify("Human Resources & Ops!"), "human-resources-ops");
  assert.equal(
    toIsoUtc("2026-12-28T00:00:00Z"),
    "2026-12-28T00:00:00.000Z",
  );
});
