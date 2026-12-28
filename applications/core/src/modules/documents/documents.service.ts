import { Op } from "sequelize";
import { check } from "../../common/contract/response.js";
import {
  buildPagination,
  parseSort,
  toOffsetLimit,
  type PaginationQuery,
} from "../../common/pagination/pagination.js";
import {
  employeeVisibilityScope,
  isHrOrAdmin,
  ownedEmployeeScope,
} from "../../common/scope/index.js";
import { ERROR_CODES } from "../../constants/index.js";
import { Document, Employee } from "../../database/models/index.js";
import { db } from "../../database/sequelize.js";
import type { Actor } from "../../types/index.js";
import type {
  AuditLogService} from "../audit-logs/audit-logs.service.js";
import {
  auditLogService,
} from "../audit-logs/audit-logs.service.js";
import type {
  EmployeeService} from "../employees/employees.service.js";
import {
  employeeService,
} from "../employees/employees.service.js";
import { uploadMetaSchema } from "./documents.schema.js";

export class DocumentService {
  constructor(
    private readonly employees: EmployeeService = employeeService,
    private readonly audit: AuditLogService = auditLogService,
  ) {}

  private detectMimeType(b: Buffer): string | undefined {
    if (b.subarray(0, 8).equals(Buffer.from("89504e470d0a1a0a", "hex"))) {
      return "image/png";
    }
    if (b.subarray(0, 3).equals(Buffer.from("ffd8ff", "hex"))) {
      return "image/jpeg";
    }
    if (
      b.toString("ascii", 0, 4) === "RIFF" &&
      b.toString("ascii", 8, 12) === "WEBP"
    ) {
      return "image/webp";
    }
    if (b.toString("ascii", 0, 5) === "%PDF-") {
      return "application/pdf";
    }
    return undefined;
  }

  async list(me: Actor, query: PaginationQuery) {
    const { page, limit, offset } = toOffsetLimit(query);
    const { field, direction } = parseSort(
      query.sort,
      ["id", "created", "name", "category", "size"] as const,
      "id",
      "DESC",
    );
    const scopeWhere = ownedEmployeeScope(me);
    const searchWhere = query.q
      ? {
          [Op.or]: [
            { name: { [Op.iLike]: `%${query.q}%` } },
            { category: { [Op.iLike]: `%${query.q}%` } },
          ],
        }
      : {};

    const { rows, count } = await Document.findAndCountAll({
      attributes: { exclude: ["bytes"] },
      where: { ...scopeWhere, ...searchWhere },
      order: [[field, direction]],
      limit,
      offset,
    });

    return {
      items: rows,
      pagination: buildPagination(page, limit, count),
    };
  }

  async readBinary(me: Actor, id: number, avatar: boolean) {
    if (avatar) {
      const person = await Employee.findOne({
        where: { id, ...employeeVisibilityScope(me) },
        attributes: ["photo", "photoType"],
      });
      check(
        person?.photo && person.photoType,
        "Employee photo not found.",
        404,
        ERROR_CODES.NOT_FOUND,
      );
      return { name: "portrait", bytes: person.photo, type: person.photoType };
    }
    const data = await Document.findOne({
      where: { id, ...ownedEmployeeScope(me) },
      attributes: ["name", "type", "bytes"],
    });
    check(data, "Document not found.", 404, ERROR_CODES.NOT_FOUND);
    return data;
  }

  async upload(
    me: Actor,
    employeeId: number,
    file: Express.Multer.File | undefined,
    body: Record<string, unknown>,
    avatar: boolean,
  ) {
    check(isHrOrAdmin(me) || me.employee === employeeId);
    const detected = file ? this.detectMimeType(file.buffer) : undefined;
    check(
      file &&
        file.size > 0 &&
        file.size <= 5_242_880 &&
        file.mimetype === detected &&
        (!avatar || file.mimetype !== "application/pdf"),
      "Provide a valid image (JPG, PNG, WebP) or PDF file up to 5 MB.",
      400,
      ERROR_CODES.INVALID_FILE_TYPE,
    );

    return db.transaction(async (transaction) => {
      const person = await this.employees.lockEmployee(employeeId, transaction);
      let key = employeeId;
      if (avatar) {
        await person.update(
          { photo: file.buffer, photoType: file.mimetype },
          { transaction },
        );
      } else {
        const fields = uploadMetaSchema.parse({
          category: body.category,
          expiry: body.expiry || null,
        });
        const created = await Document.create(
          {
            ...fields,
            employee: employeeId,
            bytes: file.buffer,
            type: file.mimetype,
            name: file.originalname.slice(0, 200),
            size: file.size,
            created: new Date(),
          },
          { transaction },
        );
        key = created.id;
      }
      await this.audit.record(
        me,
        avatar ? "Mengubah foto profil" : "Mengunggah dokumen",
        employeeId,
        transaction,
      );
      return { id: key };
    });
  }

  async verify(me: Actor, employeeId: number, documentId: number) {
    check(isHrOrAdmin(me));
    return db.transaction(async (transaction) => {
      const row = await Document.findOne({
        where: { id: documentId, employee: employeeId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      check(row, "Document not found.", 404, ERROR_CODES.NOT_FOUND);
      await row.update({ verified: me.id }, { transaction });
      await this.audit.record(
        me,
        "Memverifikasi dokumen",
        employeeId,
        transaction,
      );
      return { id: documentId };
    });
  }

  async remove(me: Actor, employeeId: number, documentId: number) {
    check(isHrOrAdmin(me) || me.employee === employeeId);
    await db.transaction(async (transaction) => {
      const row = await Document.findOne({
        where: { id: documentId, employee: employeeId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      check(row, "Document not found.", 404, ERROR_CODES.NOT_FOUND);
      await row.destroy({ transaction });
      await this.audit.record(
        me,
        "Menghapus dokumen",
        employeeId,
        transaction,
      );
    });
  }
}

export const documentService = new DocumentService();
