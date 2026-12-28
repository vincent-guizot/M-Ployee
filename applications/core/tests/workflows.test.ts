import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import path from "node:path";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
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

class AuthClient {
  public accessToken = "";
  public refreshToken = "";

  async login(email: string, password = process.env.SEED_PASSWORD || "123") {
    const res = await supertest(app)
      .post("/api/auth/login")
      .send({ email, password })
      .expect(200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.requestId, res.headers["x-request-id"]);
    assert.equal(res.body.error, null);
    this.accessToken = res.body.data.accessToken;
    this.refreshToken = res.body.data.refreshToken;
    return res;
  }

  get(url: string) {
    return supertest(app)
      .get(url)
      .set("Authorization", `Bearer ${this.accessToken}`);
  }

  post(url: string) {
    return supertest(app)
      .post(url)
      .set("Authorization", `Bearer ${this.accessToken}`);
  }

  put(url: string) {
    return supertest(app)
      .put(url)
      .set("Authorization", `Bearer ${this.accessToken}`);
  }

  patch(url: string) {
    return supertest(app)
      .patch(url)
      .set("Authorization", `Bearer ${this.accessToken}`);
  }

  delete(url: string) {
    return supertest(app)
      .delete(url)
      .set("Authorization", `Bearer ${this.accessToken}`);
  }
}

test("EIMS business workflows: roles, directory, career history, atomic approvals, skills, documents, and audit", async (t) => {
  const admin = new AuthClient();
  const worker = new AuthClient();
  const manager = new AuthClient();
  const hr = new AuthClient();

  await t.test("Authentication and validation guards", async () => {
    const denied = await supertest(app).get("/api/workspace").expect(401);
    assert.equal(denied.body.error.code, "UNAUTHORIZED");

    const invalid = await supertest(app)
      .post("/api/auth/login")
      .send({ email: "invalid" })
      .expect(400);
    assert.equal(invalid.body.error.code, "VALIDATION_ERROR");

    await admin.login("vincent@owner.com");
    await worker.login("nadya.putri@mployee.com");
    await manager.login("anita.prameswari@mployee.com");
    await hr.login("keisha.tan@mail.com");
  });

  const getWorkspace = async (c: AuthClient) =>
    (await c.get("/api/workspace").expect(200)).body.data;

  const w = await getWorkspace(admin);
  const people = "/api/employees";
  const own = `${people}/1`;
  const unique = randomUUID();

  await t.test("4-tier role isolation", async () => {
    assert.ok(w.employees.length >= 16);
    assert.ok(w.users.length >= 16);
    assert.ok(!JSON.stringify(w).includes("sessionHash"));
    assert.ok(!JSON.stringify(w).includes("passwordHash"));
    assert.equal(w.me.role, 1);
    assert.equal(w.me.contractRole, "ADMIN");

    const workerView = await getWorkspace(worker);
    assert.deepEqual(workerView.users, []);
    assert.deepEqual(workerView.audit, []);
    assert.equal(workerView.me.contractRole, "MEMBER");

    await worker.post(people).send({}).expect(403);
    await hr.put(`${own}/access`).send({}).expect(403);
  });

  await t.test("Employees, career history, conflicts, access provisioning, and archiving", async () => {
    const payload = {
      name: "Uji Integrasi",
      dept: "Design",
      job: "Designer",
      location: "Jakarta",
      joined: "2020-04-03",
      manager: 9,
      phone: "08123456789",
      email: `${unique}@example.org`,
      bio: "",
      kind: "Tetap",
    };

    const { body } = await admin.post(people).send(payload).expect(201);
    const id = body.data.createdId as number;
    const url = `${people}/${id}`;

    await admin.post(people).send(payload).expect(409);
    await admin.put(url).send({ ...payload, manager: id }).expect(400);
    await admin
      .patch(url)
      .send({ ...payload, job: "Lead", effective: "2022-03-03" })
      .expect(200);

    const snapshot = await getWorkspace(admin);
    assert.equal(
      snapshot.histories.filter((h: { employee: number }) => h.employee === id)
        .length,
      2,
    );

    await admin
      .put(`${url}/access`)
      .send({
        email: payload.email,
        enabled: true,
        role: 4,
        password: `test-only-${unique}`,
      })
      .expect(200);

    const account = new AuthClient();
    await account.login(payload.email, `test-only-${unique}`);
    await account.get("/api/workspace").expect(200);

    // Archiving immediately revokes active JWT access and blocks archiving a manager with active reports
    await admin.patch(`${url}/archive`).expect(200);
    await account.get("/api/workspace").expect(401);
    await admin.patch(`${people}/9/archive`).expect(409);
  });

  await t.test("Atomic concurrent profile change approvals", async () => {
    const previous = (await getWorkspace(worker)).requests.find(
      (r: { status: string }) => r.status === "pending",
    );
    if (previous) {
      await hr
        .patch(`${own}/requests/${previous.id}`)
        .send({ approve: false, note: "Reset for test" })
        .expect(200);
    }

    const patch = { phone: "0812345000", bio: unique };
    const request = await worker.post(`${own}/requests`).send(patch).expect(201);
    await worker.post(`${own}/requests`).send(patch).expect(409);

    const url = `${own}/requests/${request.body.data.id}`;
    await worker.patch(url).send({ approve: true }).expect(403);
    await hr.patch(url).send({ approve: false }).expect(400);

    const results = await Promise.all([
      hr.patch(url).send({ approve: true }),
      admin.patch(url).send({ approve: true }),
    ]);
    assert.deepEqual(
      results.map((x) => x.status).sort(),
      [200, 409],
    );
    assert.equal((await getWorkspace(worker)).employees[0].bio, unique);
    await worker.patch("/api/notifications/seen").expect(200);
  });

  await t.test("Manager competency verification, privacy, and FR-001 DELETE contract", async () => {
    const skill = await worker
      .put(`${own}/skills`)
      .send({ name: "Figma", category: 1, level: 4 })
      .expect(200);
    const verifyUrl = `${own}/skills/${skill.body.data.id}/verify`;
    await worker.patch(verifyUrl).expect(403);
    await manager.patch(verifyUrl).expect(200);

    const createdDetail = await worker
      .post(`${own}/details/dependents`)
      .send({ title: "Contoh", detail: unique, start: null, end: null })
      .expect(201);
    assert.equal((await getWorkspace(manager)).dependents.length, 0);

    const deletedDetail = await worker
      .delete(`${own}/details/dependents/${createdDetail.body.data.id}`)
      .expect(200);
    assert.equal(deletedDetail.body.data, null);
    assert.equal(deletedDetail.body.message, "Deleted");
  });

  await t.test("Document & photo uploads, magic-byte check, verification, and deletion", async () => {
    await worker
      .post(`${own}/photo`)
      .attach("file", Buffer.from("invalid"), "foto.png")
      .expect(400);

    const document = await worker
      .post(`${own}/documents`)
      .field("category", "Kontrak")
      .attach("file", Buffer.from("%PDF-1.4\n%%EOF"), "uji.pdf")
      .expect(201);

    const id = document.body.data.id as number;
    const url = `/api/documents/${id}`;

    await manager.get(url).expect(404);
    await worker.get(url).expect("Content-Type", /pdf/).expect(200);
    await hr.patch(`${own}/documents/${id}/verify`).expect(200);

    const delDoc = await worker.delete(`${own}/documents/${id}`).expect(200);
    assert.equal(delDoc.body.data, null);
    await admin.get(url).expect(404);
    assert.ok((await getWorkspace(admin)).audit.length > 4);
  });

  await t.test("Logout revokes refresh token", async () => {
    await worker
      .post("/api/auth/logout")
      .send({ refreshToken: worker.refreshToken })
      .expect(200);
    await supertest(app)
      .post("/api/auth/refresh")
      .send({ refreshToken: worker.refreshToken })
      .expect(401);
  });
});
