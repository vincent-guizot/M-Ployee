import { Op, QueryTypes, type Transaction } from "sequelize";
import { check } from "../../common/contract/response.js";
import {
  buildPagination,
  parseSort,
  toOffsetLimit,
  type PaginationQuery,
} from "../../common/pagination/pagination.js";
import { isHrOrAdmin, isSuperAdmin } from "../../common/scope/index.js";
import { EIMS_ROLE_IDS, ERROR_CODES } from "../../constants/index.js";
import {
  Country,
  Department,
  Employee,
  History,
  Job,
  Location,
  User,
  UserRole,
} from "../../database/models/index.js";
import { db } from "../../database/sequelize.js";
import type { Actor } from "../../types/index.js";
import type {
  AuditLogService} from "../audit-logs/audit-logs.service.js";
import {
  auditLogService,
} from "../audit-logs/audit-logs.service.js";
import { passwords } from "../auth/auth.service.js";
import type { AccessBody, EmployeeBody } from "./employees.schema.js";

const EMPLOYEE_SORT_MAP = {
  id: "e.id",
  name: "e.name",
  joined: "e.joined",
  dept: "d.name",
  location: "l.name",
} as const;

export class EmployeeService {
  constructor(private readonly audit: AuditLogService = auditLogService) {}

  async lockEmployee(id: number, transaction: Transaction) {
    const person = await Employee.findByPk(id, {
      attributes: { exclude: ["photo"] },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    check(person, "Employee not found.", 404, ERROR_CODES.NOT_FOUND);
    return person;
  }

  private async lockHierarchy(transaction: Transaction) {
    await db.query("SELECT pg_advisory_xact_lock(70317)", { transaction });
  }

  async list(me: Actor, query: PaginationQuery) {
    const hr = isHrOrAdmin(me);
    const { page, limit, offset } = toOffsetLimit(query);
    const { field, direction } = parseSort(
      query.sort,
      ["id", "name", "joined", "dept", "location"] as const,
      "id",
      "ASC",
    );
    const conditions: string[] = [];
    const binds: unknown[] = [];

    if (!hr) {
      conditions.push("e.active = true");
    }
    if (query.q) {
      binds.push(`%${query.q.toLowerCase()}%`);
      const idx = `$${binds.length}`;
      conditions.push(
        `(LOWER(e.name) LIKE ${idx} OR LOWER(e.email) LIKE ${idx} OR LOWER(d.name) LIKE ${idx} OR LOWER(j.name) LIKE ${idx} OR LOWER(l.name) LIKE ${idx})`,
      );
    }

    const whereSql =
      conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const [countRow] = await db.query<{ count: string }>(
      `SELECT COUNT(*)::int AS count
       FROM employees e
       JOIN departments d ON d.id = e.dept
       JOIN jobs j ON j.id = e.job
       JOIN locations l ON l.id = e.location
       ${whereSql}`,
      { bind: binds, type: QueryTypes.SELECT },
    );

    const items = await db.query(
      `SELECT
         e.id, e.name, e.email, e.phone, e.avatar,
         e.photo IS NOT NULL AS photo,
         e.bio, e.joined, e.active, e.manager,
         d.name AS dept, j.name AS job, l.name AS location, e.kind
       FROM employees e
       JOIN departments d ON d.id = e.dept
       JOIN jobs j ON j.id = e.job
       JOIN locations l ON l.id = e.location
       ${whereSql}
       ORDER BY ${EMPLOYEE_SORT_MAP[field]} ${direction}, e.id ASC
       LIMIT ${limit} OFFSET ${offset}`,
      { bind: binds, type: QueryTypes.SELECT },
    );

    return {
      items,
      pagination: buildPagination(page, limit, Number(countRow?.count ?? 0)),
    };
  }

  async getById(me: Actor, id: number) {
    const hr = isHrOrAdmin(me);
    const [row] = await db.query(
      `SELECT
         e.id, e.name, e.email, e.phone, e.avatar,
         e.photo IS NOT NULL AS photo,
         e.bio, e.joined, e.active, e.manager,
         d.name AS dept, j.name AS job, l.name AS location, e.kind
       FROM employees e
       JOIN departments d ON d.id = e.dept
       JOIN jobs j ON j.id = e.job
       JOIN locations l ON l.id = e.location
       WHERE e.id = $1 ${hr ? "" : "AND e.active = true"}`,
      { bind: [id], type: QueryTypes.SELECT },
    );
    check(row, "Employee not found.", 404, ERROR_CODES.NOT_FOUND);
    return row;
  }

  async save(me: Actor, id: number | null, input: EmployeeBody) {
    check(isHrOrAdmin(me));
    const today = new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
    check(
      input.joined <= today,
      "Join date cannot be in the future.",
      400,
      ERROR_CODES.FUTURE_JOIN_DATE,
    );

    return db.transaction(async (transaction) => {
      await this.lockHierarchy(transaction);
      const prior = id ? await this.lockEmployee(id, transaction) : null;
      check(
        !prior || prior.joined === input.joined,
        "Join date is locked to preserve career history.",
        400,
        ERROR_CODES.JOIN_DATE_LOCKED,
      );

      if (input.manager) {
        const [status] = await db.query<{ valid: boolean; cycle: boolean }>(
          `WITH RECURSIVE parents AS (
             SELECT id, manager FROM employees WHERE id = $1 AND active
             UNION
             SELECT e.id, e.manager FROM employees e JOIN parents p ON p.manager = e.id
           )
           SELECT count(*) > 0 AS valid, bool_or(id = $2) AS cycle FROM parents`,
          {
            bind: [input.manager, id ?? -1],
            type: QueryTypes.SELECT,
            transaction,
          },
        );
        check(
          status.valid && !status.cycle,
          "Selected manager is inactive or creates a reporting cycle.",
          400,
          ERROR_CODES.HIERARCHY_CYCLE,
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
      check(
        country,
        "Country Indonesia is not configured.",
        409,
        ERROR_CODES.CONFLICT,
      );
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
            "Effective date conflicts with existing career history.",
            400,
            ERROR_CODES.EFFECTIVE_DATE_INVALID,
          );
          await last.update({ end: start }, { transaction });
        }
        await History.create(
          { ...position, employee: employee.id, start },
          { transaction },
        );
      }

      await this.audit.record(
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

  async archive(me: Actor, id: number) {
    check(isHrOrAdmin(me) && me.employee !== id);
    return db.transaction(async (transaction) => {
      await this.lockHierarchy(transaction);
      const person = await this.lockEmployee(id, transaction);
      const account = await User.findOne({
        where: { employee: id },
        transaction,
      });
      if (!isSuperAdmin(me) && account) {
        check(
          !(await UserRole.count({
            where: {
              user: account.id,
              role: { [Op.lte]: EIMS_ROLE_IDS.HR_ADMIN },
            },
            transaction,
          })),
        );
      }
      if (person.active) {
        check(
          !(await Employee.count({
            where: { manager: id, active: true },
            transaction,
          })),
          "Reassign active direct reports to another manager before archiving.",
          409,
          ERROR_CODES.ACTIVE_SUBORDINATES,
        );
        if (account) {
          await account.update(
            { enabled: false, sessionHash: null, sessionExpiry: null },
            { transaction },
          );
        }
      } else if (person.manager) {
        check(
          await Employee.count({
            where: { id: person.manager, active: true },
            transaction,
          }),
          "Reactivate or update the employee's manager first.",
          409,
          ERROR_CODES.INACTIVE_MANAGER,
        );
      }
      await person.update({ active: !person.active }, { transaction });
      await this.audit.record(
        me,
        person.active ? "Mengaktifkan karyawan" : "Mengarsipkan karyawan",
        id,
        transaction,
      );
      return { active: person.active };
    });
  }

  async updateAccess(me: Actor, id: number, data: AccessBody) {
    check(isSuperAdmin(me) && me.employee !== id);
    const hashed = data.password ? await passwords.hash(data.password) : null;
    return db.transaction(async (transaction) => {
      const employee = await this.lockEmployee(id, transaction);
      check(employee.active);
      const existing = await User.findOne({
        where: { employee: id },
        transaction,
      });
      const passwordHash = hashed || existing?.passwordHash;
      check(
        !data.enabled || passwordHash,
        "Initial password of at least 3 characters is required.",
        400,
        ERROR_CODES.PASSWORD_REQUIRED,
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
      await this.audit.record(me, "Mengubah akses akun", id, transaction);
      return { id: user.id };
    });
  }
}

export const employeeService = new EmployeeService();
