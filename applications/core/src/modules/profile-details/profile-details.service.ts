import { check } from "../../common/contract/response.js";
import { isHrOrAdmin } from "../../common/scope/index.js";
import { ERROR_CODES, type DetailKey } from "../../constants/index.js";
import { details } from "../../database/models/index.js";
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
import type { DetailBody } from "./profile-details.schema.js";

export class ProfileDetailService {
  constructor(
    private readonly employees: EmployeeService = employeeService,
    private readonly audit: AuditLogService = auditLogService,
  ) {}

  async create(
    me: Actor,
    employeeId: number,
    tableKey: DetailKey,
    body: DetailBody,
  ) {
    check(isHrOrAdmin(me) || me.employee === employeeId);
    const model = details[tableKey];
    return db.transaction(async (transaction) => {
      await this.employees.lockEmployee(employeeId, transaction);
      const created = await model.create(
        { employee: employeeId, ...body },
        { transaction },
      );
      await this.audit.record(
        me,
        "Menambahkan informasi profil",
        employeeId,
        transaction,
      );
      return { id: created.id };
    });
  }

  async remove(
    me: Actor,
    employeeId: number,
    tableKey: DetailKey,
    recordId: number,
  ) {
    check(isHrOrAdmin(me) || me.employee === employeeId);
    const model = details[tableKey];
    await db.transaction(async (transaction) => {
      await this.employees.lockEmployee(employeeId, transaction);
      const deletedCount = await model.destroy({
        where: { id: recordId, employee: employeeId },
        transaction,
      });
      check(
        deletedCount > 0,
        "Profile record not found.",
        404,
        ERROR_CODES.NOT_FOUND,
      );
      await this.audit.record(
        me,
        "Menghapus informasi profil",
        employeeId,
        transaction,
      );
    });
  }
}

export const profileDetailService = new ProfileDetailService();
