import { db } from "../config/database";
import { check } from "../helpers/response";
import { upload } from "../helpers/schema";
import { Employee, Document } from "../models";
import type { Actor } from "../types/auth";
import { log, getPerson } from "./EmployeeService";
function detect(b: Buffer) {
  if (b.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex")))
    return "image/png";
  if (b.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex")))
    return "image/jpeg";
  if (
    b.toString("ascii", 0, 4) === "RIFF" &&
    b.toString("ascii", 8, 12) === "WEBP"
  )
    return "image/webp";
  if (b.toString("ascii", 0, 5) === "%PDF-") return "application/pdf";
}
export class DocumentService {
  static async read(me: Actor, id: number, avatar: boolean) {
    if (avatar) {
      const person = await Employee.findOne({
        where: { id, ...(me.role > 2 ? { active: true } : {}) },
        attributes: ["photo", "photoType"],
      });
      check(person?.photo && person.photoType, "Foto tidak ditemukan.", 404);
      return { name: "portrait", bytes: person.photo, type: person.photoType };
    }
    const data = await Document.findOne({
      where: { id, ...(me.role > 2 ? { employee: me.employee } : {}) },
      attributes: ["name", "type", "bytes"],
    });
    check(data, "Dokumen tidak ditemukan.", 404);
    return data;
  }
  static async upload(
    me: Actor,
    id: number,
    file: Express.Multer.File | undefined,
    body: Record<string, unknown>,
    avatar: boolean,
  ) {
    check(me.role <= 2 || me.employee === id);
    check(
      file &&
        file.size &&
        file.size <= 5242880 &&
        file.mimetype === detect(file.buffer) &&
        (!avatar || file.mimetype !== "application/pdf"),
      "Gunakan gambar atau PDF yang valid hingga 5 MB.",
      400,
    );
    return db.transaction(async (transaction) => {
      const person = await getPerson(id, transaction);
      let key = id;
      if (avatar)
        await person.update(
          { photo: file.buffer, photoType: file.mimetype },
          { transaction },
        );
      else {
        const fields = upload.parse({
          category: body.category,
          expiry: body.expiry || null,
        });
        key = (
          await Document.create(
            {
              ...fields,
              employee: id,
              bytes: file.buffer,
              type: file.mimetype,
              name: file.originalname.slice(0, 200),
              size: file.size,
              created: new Date(),
            },
            { transaction },
          )
        ).id;
      }
      await log(
        me,
        avatar ? "Mengubah foto profil" : "Mengunggah dokumen",
        id,
        transaction,
      );
      return { id: key };
    });
  }
  static async update(me: Actor, id: number, key: number, verify: boolean) {
    check(me.role <= 2 || (!verify && me.employee === id));
    return db.transaction(async (transaction) => {
      const row = await Document.findOne({
        where: { id: key, employee: id },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      check(row, "Dokumen tidak ditemukan.", 404);
      if (verify) await row.update({ verified: me.id }, { transaction });
      else await row.destroy({ transaction });
      await log(
        me,
        verify ? "Memverifikasi dokumen" : "Menghapus dokumen",
        id,
        transaction,
      );
      return { id: key };
    });
  }
}
