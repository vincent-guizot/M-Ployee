import { QueryTypes, type Transaction } from "sequelize";
import { check } from "../../common/contract/response.js";
import {
  buildPagination,
  parseSort,
  toOffsetLimit,
  type PaginationQuery,
} from "../../common/pagination/pagination.js";
import { isHrOrAdmin } from "../../common/scope/index.js";
import { Audit } from "../../database/models/index.js";
import { db } from "../../database/sequelize.js";
import type { Actor } from "../../types/index.js";

const AUDIT_SORT_COLUMNS = {
  id: "a.id",
  created: "a.created",
  action: "a.action",
} as const;

export class AuditLogService {
  record(
    actor: Actor,
    action: string,
    employee: number | null,
    transaction: Transaction,
  ) {
    return Audit.create(
      { actor: actor.id, action, employee, created: new Date() },
      { transaction },
    );
  }

  async list(actor: Actor, query: PaginationQuery) {
    check(isHrOrAdmin(actor));
    const { page, limit, offset } = toOffsetLimit(query);
    const { field, direction } = parseSort(
      query.sort,
      ["id", "created", "action"] as const,
      "id",
      "DESC",
    );
    const binds: unknown[] = [];
    const whereSql = query.q
      ? (() => {
          binds.push(`%${query.q.toLowerCase()}%`);
          return `WHERE LOWER(a.action) LIKE $1 OR LOWER(e.name) LIKE $1`;
        })()
      : "";

    const [countRow] = await db.query<{ count: string }>(
      `SELECT COUNT(*)::int AS count
       FROM audit_logs a
       JOIN users u ON u.id = a.actor
       JOIN employees e ON u.employee = e.id
       ${whereSql}`,
      { bind: binds, type: QueryTypes.SELECT },
    );

    const items = await db.query(
      `SELECT a.*, e.name AS "actorName"
       FROM audit_logs a
       JOIN users u ON u.id = a.actor
       JOIN employees e ON u.employee = e.id
       ${whereSql}
       ORDER BY ${AUDIT_SORT_COLUMNS[field]} ${direction}
       LIMIT ${limit} OFFSET ${offset}`,
      { bind: binds, type: QueryTypes.SELECT },
    );

    return {
      items,
      pagination: buildPagination(page, limit, Number(countRow?.count ?? 0)),
    };
  }
}

export const auditLogService = new AuditLogService();
