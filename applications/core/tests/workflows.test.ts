import { test, after } from "node:test";
import assert from "node:assert/strict";
import supertest from "supertest";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import path from "node:path";
process.env.NODE_ENV = "test";
const { app }: typeof import("../src/app") = require("../src/app");
const {
  db,
}: typeof import("../src/config/database") = require("../src/config/database");
assert.equal(db.getDatabaseName(), "mployee_test");
for (const command of ["db:migrate", "db:seed:all"])
  execFileSync(
    process.execPath,
    [require.resolve("sequelize-cli/lib/sequelize"), command, "--env", "test"],
    { cwd: path.resolve(__dirname, ".."), env: process.env, stdio: "inherit" },
  );
const api = "/api/v1";
const agent = () => supertest.agent(app).set("x-mployee", "1");
const [admin, worker, manager, hr] = [agent(), agent(), agent(), agent()];
async function login(a: ReturnType<typeof agent>, name: string) {
  const r = await a
    .post(api + "/auth/login")
    .send({ email: name + "@vsg.example", password: process.env.SEED_PASSWORD })
    .expect(200);
  assert.equal(r.body.success, true);
  assert.equal(r.body.requestId, r.headers["x-request-id"]);
  assert.equal(r.body.error, null);
}
after(async () => db.close());
test("Kontrak API, hak akses, profil, dokumen, persetujuan dan audit", async (t) => {
  await t.test("Sesi dan validasi", async () => {
    const denied = await supertest(app)
      .get(api + "/workspace")
      .expect(401);
    assert.equal(denied.body.error.code, "UNAUTHORIZED");
    await supertest(app)
      .post(api + "/auth/login")
      .send({})
      .expect(403);
    await admin
      .post(api + "/auth/login")
      .send({ email: "invalid" })
      .expect(422);
    await login(admin, "vincent.santoso");
    await login(worker, "nadya.putri");
    await login(manager, "anita.prameswari");
    await login(hr, "keisha.tan");
  });
  const get = async (a: ReturnType<typeof agent>) =>
    (await a.get(api + "/workspace").expect(200)).body.data;
  const w = await get(admin);
  const people = api + "/employees",
    own = people + "/1",
    unique = randomUUID();
  await t.test("Pemisahan peran", async () => {
    assert.ok(w.employees.length >= 16);
    assert.ok(w.users.length >= 16);
    assert.ok(!JSON.stringify(w).includes("sessionHash"));
    assert.equal(w.me.role, 1);
    const view = await get(worker);
    assert.deepEqual(view.users, []);
    assert.deepEqual(view.audit, []);
    await worker.post(people).send({}).expect(403);
    await hr
      .put(own + "/access")
      .send({})
      .expect(403);
  });
  await t.test("Karyawan, riwayat, konflik, arsip", async () => {
    const p = {
      name: "Uji Integrasi",
      dept: "Design",
      job: "Designer",
      location: "Jakarta",
      joined: "2020-04-03",
      manager: 9,
      phone: "08123456789",
      email: unique + "@example.org",
      bio: "",
      kind: "Tetap",
    };
    const { body } = await admin.post(people).send(p).expect(201);
    const id = body.data.createdId;
    const url = people + "/" + id;
    await admin.post(people).send(p).expect(409);
    await admin
      .put(url)
      .send({ ...p, manager: id })
      .expect(400);
    await admin
      .put(url)
      .send({ ...p, job: "Lead", effective: "2022-03-03" })
      .expect(200);
    const snapshot = await get(admin);
    assert.equal(
      snapshot.histories.filter((h: { employee: number }) => h.employee === id)
        .length,
      2,
    );
    await admin
      .put(url + "/access")
      .send({
        email: p.email,
        enabled: true,
        role: 4,
        password: "test-only-" + unique,
      })
      .expect(200);
    const account = agent();
    await account
      .post(api + "/auth/login")
      .send({ email: p.email, password: "test-only-" + unique })
      .expect(200);
    await admin.patch(url + "/archive").expect(200);
    await account.get(api + "/workspace").expect(401);
    await admin.patch(people + "/9/archive").expect(409);
  });
  await t.test("Persetujuan atomik", async () => {
    const previous = (await get(worker)).requests.find(
      (r: { status: string }) => r.status === "pending",
    );
    if (previous)
      await hr
        .patch(own + "/requests/" + previous.id)
        .send({ approve: false, note: "Ulangi pengujian" })
        .expect(200);
    const patch = { phone: "0812345000", bio: unique };
    const request = await worker
      .post(own + "/requests")
      .send(patch)
      .expect(201);
    await worker
      .post(own + "/requests")
      .send(patch)
      .expect(409);
    const url = own + "/requests/" + request.body.data.id;
    await worker.patch(url).send({ approve: true }).expect(403);
    await hr.patch(url).send({ approve: false }).expect(400);
    const results = await Promise.all([
      hr.patch(url).send({ approve: true }),
      admin.patch(url).send({ approve: true }),
    ]);
    assert.deepEqual(results.map((x) => x.status).sort(), [200, 409]);
    assert.equal((await get(worker)).employees[0].bio, unique);
    await worker.patch(api + "/notifications/seen").expect(200);
  });
  await t.test("Verifikasi atasan dan privasi", async () => {
    const skill = await worker
      .put(own + "/skills")
      .send({ name: "Figma", category: 1, level: 4 })
      .expect(200);
    const url = own + "/skills/" + skill.body.data.id + "/verify";
    await worker.patch(url).expect(403);
    await manager.patch(url).expect(200);
    const response = await worker
      .post(own + "/details/dependents")
      .send({ title: "Contoh", detail: unique, start: null, end: null })
      .expect(200);
    assert.equal((await get(manager)).dependents.length, 0);
    await worker
      .delete(own + "/details/dependents/" + response.body.data.id)
      .expect(200);
  });
  await t.test("Dokumen dan keamanan unggahan", async () => {
    await worker
      .post(own + "/photo")
      .attach("file", Buffer.from("salah"), "foto.png")
      .expect(400);
    const document = await worker
      .post(own + "/documents")
      .field("category", "Kontrak")
      .attach("file", Buffer.from("%PDF-1.4\n%%EOF"), "uji.pdf")
      .expect(201);
    const id = document.body.data.id;
    const url = api + "/documents/" + id;
    await manager.get(url).expect(404);
    await worker.get(url).expect("Content-Type", /pdf/).expect(200);
    await hr.patch(own + "/documents/" + id + "/verify").expect(200);
    await worker.delete(own + "/documents/" + id).expect(200);
    await admin.get(url).expect(404);
    assert.ok((await get(admin)).audit.length > 4);
  });
  await worker.post(api + "/auth/logout").expect(200);
  await worker.get(api + "/workspace").expect(401);
});
