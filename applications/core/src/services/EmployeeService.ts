import { Op, QueryTypes, type Transaction } from "sequelize";
import { db } from "../config/database";
import { check } from "../helpers/response";
import * as schema from "../helpers/schema";
import {
  Audit,
  Employee,
  History,
  Department,
  Job,
  Location,
  Country,
  User,
  UserRole,
} from "../models";
import type { Actor } from "../types/auth";
import { passwords } from "./AuthService";
export function log(
  me: Actor,
  action: string,
  employee: number,
  transaction: Transaction,
) {
  return Audit.create(
    { actor: me.id, action, employee, created: new Date() },
    { transaction },
  );
}
export async function getPerson(id: number, tx: Transaction) {
  const p = await Employee.findByPk(id, {
    attributes: { exclude: ["photo"] },
    transaction: tx,
    lock: tx.LOCK.UPDATE,
  });
  check(p, "Karyawan tidak ditemukan.", 404);
  return p;
}
async function lockHierarchy(transaction: Transaction) {
  // Serialize concurrent changes to reporting lines, including archive/restore.
  await db.query("SELECT pg_advisory_xact_lock(70317)", { transaction });
}
export class EmployeeService {
  static async save(me: Actor, id: number | null, body: unknown) {
    check(me.role <= 2);
    const input = schema.employee.parse(body);
    const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    check(
      input.joined <= today,
      "Tanggal bergabung tidak boleh di masa depan.",
      400,
    );
    return db.transaction(async (transaction) => {
      await lockHierarchy(transaction);
      const prior = id ? await getPerson(id, transaction) : null;
      check(
        !prior || prior.joined === input.joined,
        "Tanggal bergabung dikunci untuk menjaga riwayat.",
        400,
      );
      if (input.manager) {
        const [status] = await db.query<{ valid: boolean; cycle: boolean }>(
          `WITH RECURSIVE parents AS (
     SELECT id,manager FROM employees WHERE id=$1 AND active
     UNION SELECT e.id,e.manager FROM employees e JOIN parents p ON p.manager=e.id)
     SELECT count(*)>0 AS valid,bool_or(id=$2) AS cycle FROM parents`,
          {
            bind: [input.manager, id ?? -1],
            type: QueryTypes.SELECT,
            transaction,
          },
        );
        check(
          status.valid && !status.cycle,
          "Atasan tidak aktif atau menyebabkan hierarki melingkar.",
          400,
        );
      }
      const [dept] = await Department.findOrCreate({
        where: { name: input.dept },
        transaction,
      });
      const [job] = await Job.findOrCreate({
        where: { name: input.job },
        transaction,
      });
      const country = await Country.findOne({
        where: { name: "Indonesia" },
        transaction,
      });
      check(country, "Negara Indonesia belum dikonfigurasi.", 409);
      const [location] = await Location.findOrCreate({
        where: { name: input.location },
        defaults: { name: input.location, country: country.id },
        transaction,
      });
      const position = {
        dept: dept.id,
        job: job.id,
        location: location.id,
        kind: input.kind,
        manager: input.manager,
      };
      const changed =
        !prior ||
        (Object.keys(position) as (keyof typeof position)[]).some(
          (k) => prior[k] !== position[k],
        );
      const { effective, ...data } = input;
      const values = { ...data, ...position };
      const employee = prior
        ? await prior.update(values, { transaction })
        : await Employee.create({ ...values, active: true }, { transaction });
      if (changed) {
        const start = prior ? effective || today : input.joined;
        if (prior) {
          const last = await History.findOne({
            where: { employee: employee.id, end: null },
            transaction,
          });
          check(
            last && last.start <= start && start <= today,
            "Periksa tanggal efektif terhadap riwayat karier.",
            400,
          );
          await last.update({ end: start }, { transaction });
        }
        await History.create(
          { ...position, employee: employee.id, start },
          { transaction },
        );
      }
      await log(
        me,
        !prior
          ? "Menambahkan karyawan"
          : changed
            ? "Memperbarui penempatan karyawan"
            : "Memperbarui profil",
        employee.id,
        transaction,
      );
      return { id: employee.id, createdId: prior ? undefined : employee.id };
    });
  }
  static async archive(me: Actor, id: number) {
    check(me.role <= 2 && me.employee !== id);
    return db.transaction(async (transaction) => {
      await lockHierarchy(transaction);
      const person = await getPerson(id, transaction);
      const account = await User.findOne({
        where: { employee: id },
        transaction,
      });
      if (me.role !== 1 && account)
        check(
          !(await UserRole.count({
            where: { user: account.id, role: { [Op.lte]: 2 } },
            transaction,
          })),
        );
      if (person.active) {
        check(
          !(await Employee.count({
            where: { manager: id, active: true },
            transaction,
          })),
          "Alihkan anggota tim ke atasan lain terlebih dahulu.",
          409,
        );
        if (account)
          await account.update(
            { enabled: false, sessionHash: null, sessionExpiry: null },
            { transaction },
          );
      } else if (person.manager)
        check(
          await Employee.count({
            where: { id: person.manager, active: true },
            transaction,
          }),
          "Aktifkan atau ubah atasan terlebih dahulu.",
          409,
        );
      await person.update({ active: !person.active }, { transaction });
      await log(
        me,
        person.active ? "Mengaktifkan karyawan" : "Mengarsipkan karyawan",
        id,
        transaction,
      );
      return { active: person.active };
    });
  }
  static async access(me: Actor, id: number, body: unknown) {
    check(me.role === 1 && me.employee !== id);
    const data = schema.access.parse(body);
    const hashed = data.password ? await passwords.hash(data.password) : null;
    return db.transaction(async (transaction) => {
      const employee = await getPerson(id, transaction);
      check(employee.active);
      const existing = await User.findOne({
        where: { employee: id },
        transaction,
      });
      const passwordHash = hashed || existing?.passwordHash;
      check(
        !data.enabled || passwordHash,
        "Isi kata sandi awal minimal 12 karakter.",
        400,
      );
      const attrs = {
        employee: id,
        enabled: data.enabled,
        email: data.email,
        passwordHash,
        sessionHash: null,
        sessionExpiry: null,
      };
      const user = existing
        ? await existing.update(attrs, { transaction })
        : await User.create(attrs, { transaction });
      await UserRole.upsert(
        { user: user.id, role: data.role },
        { transaction },
      );
      await log(me, "Mengubah akses akun", id, transaction);
      return { id: user.id };
    });
  }
}
