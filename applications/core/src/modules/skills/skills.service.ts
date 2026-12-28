import { QueryTypes } from "sequelize";
import { check } from "../../common/contract/response.js";
import {
  buildPagination,
  parseSort,
  toOffsetLimit,
  type PaginationQuery,
} from "../../common/pagination/pagination.js";
import { isHrOrAdmin } from "../../common/scope/index.js";
import { EIMS_ROLE_IDS, ERROR_CODES } from "../../constants/index.js";
import { EmployeeSkill, Skill } from "../../database/models/index.js";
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
import type { SkillBody } from "./skills.schema.js";

const SKILL_SORT_COLUMNS = {
  id: "s.id",
  name: "s.name",
  category: "c.name",
} as const;

export class SkillService {
  constructor(
    private readonly employees: EmployeeService = employeeService,
    private readonly audit: AuditLogService = auditLogService,
  ) {}

  async listCatalog(query: PaginationQuery) {
    const { page, limit, offset } = toOffsetLimit(query);
    const { field, direction } = parseSort(
      query.sort,
      ["id", "name", "category"] as const,
      "name",
      "ASC",
    );
    const binds: unknown[] = [];
    const whereSql = query.q
      ? (() => {
          binds.push(`%${query.q.toLowerCase()}%`);
          return `WHERE LOWER(s.name) LIKE $1 OR LOWER(c.name) LIKE $1`;
        })()
      : "";

    const [countRow] = await db.query<{ count: string }>(
      `SELECT COUNT(*)::int AS count
       FROM skills s
       JOIN skill_categories c ON s.category = c.id
       ${whereSql}`,
      { bind: binds, type: QueryTypes.SELECT },
    );

    const items = await db.query(
      `SELECT s.id, s.name, s.category, c.name AS "categoryName"
       FROM skills s
       JOIN skill_categories c ON s.category = c.id
       ${whereSql}
       ORDER BY ${SKILL_SORT_COLUMNS[field]} ${direction}
       LIMIT ${limit} OFFSET ${offset}`,
      { bind: binds, type: QueryTypes.SELECT },
    );

    return {
      items,
      pagination: buildPagination(page, limit, Number(countRow?.count ?? 0)),
    };
  }

  async upsertForEmployee(me: Actor, employeeId: number, input: SkillBody) {
    check(isHrOrAdmin(me) || me.employee === employeeId);
    const { name, category, level } = input;
    return db.transaction(async (transaction) => {
      await this.employees.lockEmployee(employeeId, transaction);
      const [skill] = await Skill.findOrCreate({
        where: { name },
        defaults: { name, category },
        transaction,
      });
      const [row, created] = await EmployeeSkill.findOrCreate({
        where: { employee: employeeId, skill: skill.id },
        defaults: { employee: employeeId, skill: skill.id, level },
        transaction,
      });
      const verified = isHrOrAdmin(me) && me.employee !== employeeId ? me.id : null;
      if (!created || verified) {
        await row.update({ level, verified }, { transaction });
      }
      await this.audit.record(
        me,
        `Memperbarui kompetensi ${name}`,
        employeeId,
        transaction,
      );
      return { id: row.id };
    });
  }

  async verify(me: Actor, employeeId: number, skillRecordId: number) {
    return db.transaction(async (transaction) => {
      const person = await this.employees.lockEmployee(employeeId, transaction);
      check(
        isHrOrAdmin(me) ||
          (me.role === EIMS_ROLE_IDS.MANAGER && person.manager === me.employee),
      );
      const row = await EmployeeSkill.findOne({
        where: { employee: employeeId, id: skillRecordId },
        transaction,
      });
      check(row, "Competency record not found.", 404, ERROR_CODES.NOT_FOUND);
      await row.update({ verified: me.id }, { transaction });
      await this.audit.record(
        me,
        "Memverifikasi kompetensi",
        employeeId,
        transaction,
      );
      return { id: skillRecordId };
    });
  }

  async remove(me: Actor, employeeId: number, skillRecordId: number) {
    await db.transaction(async (transaction) => {
      await this.employees.lockEmployee(employeeId, transaction);
      check(isHrOrAdmin(me) || me.employee === employeeId);
      const row = await EmployeeSkill.findOne({
        where: { employee: employeeId, id: skillRecordId },
        transaction,
      });
      check(row, "Competency record not found.", 404, ERROR_CODES.NOT_FOUND);
      await row.destroy({ transaction });
      await this.audit.record(
        me,
        "Menghapus kompetensi",
        employeeId,
        transaction,
      );
    });
  }
}

export const skillService = new SkillService();
