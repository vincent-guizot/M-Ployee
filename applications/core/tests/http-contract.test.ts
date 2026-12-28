import assert from "node:assert/strict";
import { after, test } from "node:test";
import supertest from "supertest";

process.env.NODE_ENV = "test";

const { app } = await import("../src/app.js");
const { db } = await import("../src/database/sequelize.js");

after(async () => {
  await db.close();
});

test("HTTP contract surface: 6-key envelope, requestId, Swagger, auth guards, validation, and 404", async (t) => {
  await t.test("GET /api/health returns HTTP 200 with 6-key envelope even when DB is unreachable", async () => {
    const res = await supertest(app)
      .get("/api/health")
      .set("X-Request-Id", "req_unit_health_01")
      .expect(200);

    assert.deepEqual(
      Object.keys(res.body).sort(),
      ["data", "error", "message", "meta", "requestId", "success"],
    );
    assert.equal(res.body.success, true);
    assert.equal(res.body.requestId, "req_unit_health_01");
    assert.equal(res.headers["x-request-id"], "req_unit_health_01");
    assert.ok(["UP", "DOWN"].includes(res.body.data.status));
    assert.ok(["CONNECTED", "DISCONNECTED"].includes(res.body.data.database));
    assert.equal(res.body.data.application, "M-Ployee");
  });

  await t.test("GET /api/version, /api/public, and /api/docs serve metadata and OpenAPI 3.0.3", async () => {
    const ver = await supertest(app).get("/api/version").expect(200);
    assert.equal(ver.body.success, true);
    assert.equal(ver.body.data.name, "M-Ployee");
    assert.equal(ver.body.data.version, "1.0.0");

    const pub = await supertest(app).get("/api/public").expect(200);
    assert.equal(pub.body.success, true);
    assert.equal(pub.body.data.docsUrl, "/api/docs");

    const spec = await supertest(app).get("/api/docs.json").expect(200);
    assert.equal(spec.body.openapi, "3.0.3");
    assert.ok(spec.body.paths["/api/health"]);
    assert.ok(spec.body.paths["/api/monitoring"]);
    assert.ok(spec.body.paths["/api/activities"]);
    assert.ok(spec.body.paths["/api/auth/login"]);
    assert.ok(spec.body.paths["/api/auth/refresh"]);
    assert.ok(spec.body.paths["/api/auth/me"]);
    assert.ok(spec.body.paths["/api/employees"]);
    assert.ok(spec.body.paths["/api/notifications"]);
    assert.ok(spec.body.paths["/api/audit-logs"]);
    assert.ok(spec.body.paths["/api/profile-requests"]);
    assert.ok(spec.body.paths["/api/skills"]);

    const swaggerHtml = await supertest(app).get("/api/docs/").expect(200);
    assert.match(swaggerHtml.text, /Swagger UI|M-Ployee API Docs/i);
  });

  await t.test("Protected endpoints reject missing or invalid Bearer tokens with 401 UNAUTHORIZED", async () => {
    for (const route of [
      "/api/monitoring",
      "/api/activities",
      "/api/stats",
      "/api/auth/me",
      "/api/workspace",
      "/api/notifications",
      "/api/audit-logs",
      "/api/profile-requests",
      "/api/skills",
      "/api/employees",
      "/api/documents",
    ]) {
      const anon = await supertest(app).get(route).expect(401);
      assert.equal(anon.body.success, false);
      assert.equal(anon.body.error.code, "UNAUTHORIZED");
    }

    const malformed = await supertest(app)
      .get("/api/auth/me")
      .set("Authorization", "Basic abc")
      .expect(401);
    assert.equal(malformed.body.error.code, "UNAUTHORIZED");

    const forged = await supertest(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid.jwt.token")
      .expect(401);
    assert.equal(forged.body.error.code, "UNAUTHORIZED");
  });

  await t.test("Zod body validation returns 400 VALIDATION_ERROR and unknown routes return 404 NOT_FOUND", async () => {
    const badLogin = await supertest(app)
      .post("/api/auth/login")
      .send({ email: "bad-email", password: "" })
      .expect(400);
    assert.equal(badLogin.body.success, false);
    assert.equal(badLogin.body.error.code, "VALIDATION_ERROR");
    assert.ok(Array.isArray(badLogin.body.error.details));
    assert.ok(badLogin.body.error.details.length >= 1);

    const badRefresh = await supertest(app)
      .post("/api/auth/refresh")
      .send({})
      .expect(400);
    assert.equal(badRefresh.body.error.code, "VALIDATION_ERROR");

    const unknown = await supertest(app).get("/api/nonexistent-route").expect(404);
    assert.equal(unknown.body.success, false);
    assert.equal(unknown.body.error.code, "NOT_FOUND");
  });
});
