import { Op } from "sequelize";
import { db } from "../config/database";
import { check } from "../helpers/response";
import * as schema from "../helpers/schema";
import {
  details,
  Skill,
  EmployeeSkill,
  Notification,
  Change,
  User,
  UserRole,
} from "../models";
import type { Actor } from "../types/auth";
import { log, getPerson } from "./EmployeeService";
export class ProfileService {
  static async request(me: Actor, id: number, body: unknown) {
    check(me.employee === id);
    const after = schema.contact.parse(body);
    return db.transaction(async (transaction) => {
      const person = await getPerson(id, transaction);
      const before = { phone: person.phone, bio: person.bio };
      check(
        before.phone !== after.phone || before.bio !== after.bio,
        "Belum ada perubahan.",
        400,
      );
      check(
        !(await Change.count({
          where: { employee: id, status: "pending" },
          transaction,
        })),
        "Masih ada pengajuan yang menunggu.",
        409,
      );
      const row = await Change.create(
        {
          employee: id,
          author: me.id,
          before,
          after,
          status: "pending",
          created: new Date(),
        },
        { transaction },
      );
      const staff = await User.findAll({
        where: { enabled: true },
        attributes: ["id"],
        include: [
          {
            model: UserRole,
            as: "assignment",
            attributes: [],
            required: true,
            where: { role: { [Op.lte]: 2 } },
          },
        ],
        transaction,
      });
      await Notification.bulkCreate(
        staff.map((u) => ({
          recipient: u.id,
          message: person.name + " mengajukan perubahan profil.",
          created: new Date(),
          target: "approvals",
          seen: false,
        })),
        { transaction },
      );
      await log(me, "Mengajukan pembaruan profil", id, transaction);
      return { id: row.id };
    });
  }
  static async review(me: Actor, id: number, requestId: number, body: unknown) {
    check(me.role <= 2);
    const { approve, note } = schema.review.parse(body);
    check(approve || note, "Isi alasan penolakan.", 400);
    return db.transaction(async (transaction) => {
      const person = await getPerson(id, transaction);
      const row = await Change.findOne({
        where: { id: requestId, employee: id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      check(row, "Pengajuan tidak ditemukan.", 404);
      check(row.status === "pending", "Pengajuan sudah diproses.", 409);
      if (approve) {
        const previous = schema.contact.partial().parse(row.before);
        check(
          (Object.keys(previous) as (keyof typeof previous)[]).every(
            (k) => person[k] === previous[k],
          ),
          "Profil telah berubah. Tolak dan minta pengajuan baru.",
          409,
        );
        await person.update(schema.contact.partial().parse(row.after), {
          transaction,
        });
      }
      await row.update(
        {
          status: approve ? "approved" : "rejected",
          note,
          reviewer: me.id,
          reviewed: new Date(),
        },
        { transaction },
      );
      await Notification.create(
        {
          recipient: row.author,
          message:
            "Pengajuan profil Anda " +
            (approve ? "disetujui." : "ditolak. " + note),
          target: "approvals",
          created: new Date(),
          seen: false,
        },
        { transaction },
      );
      await log(
        me,
        approve ? "Menyetujui perubahan profil" : "Menolak perubahan profil",
        id,
        transaction,
      );
      return { status: row.status };
    });
  }
  static async detail(
    me: Actor,
    id: number,
    key: unknown,
    body: unknown,
    remove?: number,
  ) {
    check(me.role <= 2 || me.employee === id);
    const model = details[schema.detailKey.parse(key)];
    return db.transaction(async (transaction) => {
      await getPerson(id, transaction);
      let result = remove;
      if (remove)
        check(
          await model.destroy({
            where: { id: remove, employee: id },
            transaction,
          }),
          "Data tidak ditemukan.",
          404,
        );
      else
        result = (
          await model.create(
            { employee: id, ...schema.detail.parse(body) },
            { transaction },
          )
        ).id;
      await log(
        me,
        remove ? "Menghapus informasi profil" : "Menambahkan informasi profil",
        id,
        transaction,
      );
      return { id: result };
    });
  }
  static async skill(me: Actor, id: number, body: unknown) {
    check(me.role <= 2 || me.employee === id);
    const { name, category, level } = schema.skill.parse(body);
    return db.transaction(async (transaction) => {
      await getPerson(id, transaction);
      const [skill] = await Skill.findOrCreate({
        where: { name },
        defaults: { name, category },
        transaction,
      });
      const [row, created] = await EmployeeSkill.findOrCreate({
        where: { employee: id, skill: skill.id },
        defaults: { employee: id, skill: skill.id, level },
        transaction,
      });
      const verified = me.role <= 2 && me.employee !== id ? me.id : null;
      if (!created || verified)
        await row.update({ level, verified }, { transaction });
      await log(me, "Memperbarui kompetensi " + name, id, transaction);
      return { id: row.id };
    });
  }
  static async changeSkill(
    me: Actor,
    id: number,
    key: number,
    verify: boolean,
  ) {
    return db.transaction(async (transaction) => {
      const person = await getPerson(id, transaction);
      check(
        me.role <= 2 ||
          (verify
            ? me.role === 3 && person.manager === me.employee
            : me.employee === id),
      );
      const row = await EmployeeSkill.findOne({
        where: { employee: id, id: key },
        transaction,
      });
      check(row, "Kompetensi tidak ditemukan.", 404);
      if (verify) await row.update({ verified: me.id }, { transaction });
      else await row.destroy({ transaction });
      await log(
        me,
        verify ? "Memverifikasi kompetensi" : "Menghapus kompetensi",
        id,
        transaction,
      );
      return { id: key };
    });
  }
}
