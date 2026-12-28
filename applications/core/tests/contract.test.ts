import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import jwt from "jsonwebtoken";
import supertest from "supertest";

process.env.NODE_ENV = "test";

const require = createRequire(import.meta.url);
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const coreRoot = path.resolve(currentDir, "..");

const { app } = await import("../src/app.js");
const { db } = await import("../src/database/sequelize.js");

function runSequelizeCli(command: string) {
  execFileSync(
    process.execPath,
    [require.resolve("sequelize-cli/lib/sequelize"), command, "--env", "test"],
    { cwd: coreRoot, env: process.env, stdio: "pipe" },
  );
}

before(() => {
  assert.equal(db.getDatabaseName(), "mployee_test");
  runSequelizeCli("db:migrate:undo:all");
  runSequelizeCli("db:migrate");
  runSequelizeCli("db:seed:all");
});

after(async () => {
  await db.close();
});

function assertEnvelope(body: Record<string, unknown>, expectedSuccess: boolean) {
  for (const key of ["success", "message", "data", "meta", "error", "requestId"]) {
    assert.ok(key in body, `Missing envelope key: ${key}`);
  }
  assert.equal(body.success, expectedSuccess);
  assert.equal(typeof body.message, "string");
  assert.equal(typeof body.requestId, "string");
}

test("Lighthouse contract: envelope, observability, Swagger, mandatory users, JWT auth, pagination, and idempotent seed", async (t) => {
  await t.test("Open observability & Swagger endpoints follow FR-001..FR-007 and FR-020", async () => {
    const customReqId = "req_contract_check_001";
    const health = await supertest(app)
      .get("/api/health")
      .set("X-Request-Id", customReqId)
      .expect(200);
    assertEnvelope(health.body, true);
    assert.equal(health.body.requestId, customReqId);
    assert.equal(health.headers["x-request-id"], customReqId);
    assert.equal(health.body.data.status, "UP");
    assert.equal(health.body.data.database, "CONNECTED");
    assert.equal(health.body.data.application, "M-Ployee");

    const version = await supertest(app).get("/api/version").expect(200);
    assertEnvelope(version.body, true);
    assert.equal(version.body.data.name, "M-Ployee");

    const pub = await supertest(app).get("/api/public").expect(200);
    assertEnvelope(pub.body, true);
    assert.equal(pub.body.data.docsUrl, "/api/docs");

    // FR-007: Public resource exposes masked names and NO email or phone
    const pubDir = await supertest(app)
      .get("/api/public/employees?page=1&limit=5")
      .expect(200);
    assertEnvelope(pubDir.body, true);
    assert.equal(pubDir.body.data.length, 5);
    assert.equal(pubDir.body.meta.pagination.page, 1);
    assert.equal(pubDir.body.meta.pagination.limit, 5);
    assert.equal(pubDir.body.meta.pagination.total, 20);
    const serialized = JSON.stringify(pubDir.body.data);
    assert.equal(serialized.includes("@"), false);
    assert.equal("email" in pubDir.body.data[0], false);
    assert.equal("phone" in pubDir.body.data[0], false);
    assert.match(pubDir.body.data[0].name, /^[A-Za-z]+(\s[A-Z]\.)?$/);

    await supertest(app).get("/api/public/employees/99999").expect(404);

    // FR-020: Swagger UI & OpenAPI JSON
    const spec = await supertest(app).get("/api/docs.json").expect(200);
    assert.equal(spec.body.openapi, "3.0.3");
    assert.ok(spec.body.paths["/api/auth/login"]);
    assert.ok(spec.body.paths["/api/monitoring"]);
    await supertest(app).get("/api/docs/").expect(200);
  });

  await t.test("All 5 mandatory users can authenticate with password 123", async () => {
    const mandatoryAccounts: Array<[string, "ADMIN" | "MEMBER"]> = [
      ["vincent@owner.com", "ADMIN"],
      ["admin@mail.com", "ADMIN"],
      ["tests@mail.com", "MEMBER"],
      ["dino@mail.com", "MEMBER"],
      ["dina@mail.com", "MEMBER"],
    ];

    for (const [email, expectedRole] of mandatoryAccounts) {
      const res = await supertest(app)
        .post("/api/auth/login")
        .send({ email, password: "123" })
        .expect(200);
      assert.equal(res.body.data.user.email, email);
      assert.equal(res.body.data.user.role, expectedRole);
    }
  });

  await t.test("Protected observability enforces 401 anonymous, 403 MEMBER, 200 ADMIN", async () => {
    const anonMon = await supertest(app).get("/api/monitoring").expect(401);
    assertEnvelope(anonMon.body, false);
    assert.equal(anonMon.body.error.code, "UNAUTHORIZED");

    await supertest(app).get("/api/activities").expect(401);

    const memberLogin = await supertest(app)
      .post("/api/auth/login")
      .send({ email: "nadya.putri@mployee.com", password: "123" })
      .expect(200);

    const adminLogin = await supertest(app)
      .post("/api/auth/login")
      .send({ email: "vincent@owner.com", password: "123" })
      .expect(200);

    const memberToken = memberLogin.body.data.accessToken as string;
    const adminToken = adminLogin.body.data.accessToken as string;

    // FR-012: Verify JWT payload strictly { sub, role, iat, exp } with no email or name
    const decoded = jwt.decode(adminToken) as Record<string, unknown>;
    assert.deepEqual(Object.keys(decoded).sort(), ["exp", "iat", "role", "sub"]);
    assert.equal(decoded.role, "ADMIN");

    const forbidden = await supertest(app)
      .get("/api/monitoring")
      .set("Authorization", `Bearer ${memberToken}`)
      .expect(403);
    assert.equal(forbidden.body.error.code, "FORBIDDEN");

    await supertest(app)
      .get("/api/activities")
      .set("Authorization", `Bearer ${memberToken}`)
      .expect(403);

    const okMon = await supertest(app)
      .get("/api/monitoring")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
    assert.equal(okMon.body.data.database.status, "CONNECTED");
    assert.equal(typeof okMon.body.data.memory.rss, "number");

    const okAct = await supertest(app)
      .get("/api/activities")
      .set("Authorization", `Bearer ${adminToken}`)
      .expect(200);
    assert.ok(Array.isArray(okAct.body.data));
    assert.ok(okAct.body.data.length > 0 && okAct.body.data.length <= 30);
    assert.equal(okAct.body.data[0].application, "M-Ployee");
  });

  await t.test("JWT login, /auth/me, refresh rotation, and refresh-as-access rejection", async () => {
    const invalidInput = await supertest(app)
      .post("/api/auth/login")
      .send({ email: "not-an-email" })
      .expect(400);
    assertEnvelope(invalidInput.body, false);
    assert.equal(invalidInput.body.error.code, "VALIDATION_ERROR");
    assert.ok(Array.isArray(invalidInput.body.error.details));

    const wrongPwd = await supertest(app)
      .post("/api/auth/login")
      .send({ email: "nadya.putri@mployee.com", password: "wrong-password" })
      .expect(401);
    assert.equal(wrongPwd.body.error.code, "UNAUTHORIZED");

    const loginRes = await supertest(app)
      .post("/api/auth/login")
      .send({ email: "nadya.putri@mployee.com", password: "123" })
      .expect(200);

    const { accessToken, refreshToken, expiresIn } = loginRes.body.data;
    assert.equal(expiresIn, 900);

    // Refresh token MUST NOT be accepted as an access token
    await supertest(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${refreshToken}`)
      .expect(401);

    // /api/auth/me returns id, email, name, role without secrets
    const meRes = await supertest(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${accessToken}`)
      .expect(200);
    assert.equal(meRes.body.data.email, "nadya.putri@mployee.com");
    assert.equal(meRes.body.data.name, "Nadya Putri");
    assert.equal(meRes.body.data.role, "MEMBER");
    assert.equal("passwordHash" in meRes.body.data, false);
    assert.equal("sessionHash" in meRes.body.data, false);

    // Refresh rotation works once, and replaying the old refresh token fails with 401
    const refreshed = await supertest(app)
      .post("/api/auth/refresh")
      .send({ refreshToken })
      .expect(200);
    assert.ok(refreshed.body.data.accessToken);
    assert.notEqual(refreshed.body.data.refreshToken, refreshToken);

    await supertest(app)
      .post("/api/auth/refresh")
      .send({ refreshToken })
      .expect(401);

    // Paginated /api/employees list & 404 unknown route
    const empPage = await supertest(app)
      .get("/api/employees?page=1&limit=4&sort=-joined&q=Design")
      .set("Authorization", `Bearer ${refreshed.body.data.accessToken}`)
      .expect(200);
    assertEnvelope(empPage.body, true);
    assert.equal(empPage.body.meta.pagination.page, 1);
    assert.equal(empPage.body.meta.pagination.limit, 4);

    const unknownRoute = await supertest(app)
      .get("/api/does-not-exist")
      .expect(404);
    assert.equal(unknownRoute.body.error.code, "NOT_FOUND");
  });

  await t.test("Running db:seed twice is idempotent and creates no duplicates", async () => {
    const [beforeCount] = (await db.query(
      "SELECT COUNT(*)::int AS total FROM employees",
    )) as [{ total: number }[], unknown];
    runSequelizeCli("db:seed:all");
    const [afterCount] = (await db.query(
      "SELECT COUNT(*)::int AS total FROM employees",
    )) as [{ total: number }[], unknown];
    assert.equal(afterCount[0].total, beforeCount[0].total);
    assert.equal(afterCount[0].total, 20);
  });
});
