import { Op } from "sequelize";
import { check } from "../../common/contract/response.js";
import {
  buildPagination,
  parseSort,
  toOffsetLimit,
  type PaginationQuery,
} from "../../common/pagination/pagination.js";
import { isHrOrAdmin, ownedEmployeeScope } from "../../common/scope/index.js";
import { EIMS_ROLE_IDS, ERROR_CODES } from "../../constants/index.js";
import { Change, User, UserRole } from "../../database/models/index.js";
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
import type { ContactBody } from "../employees/employees.schema.js";
import type {
  NotificationService} from "../notifications/notifications.service.js";
import {
  notificationService,
} from "../notifications/notifications.service.js";
import { contactBodySchema, type ReviewBody } from "./profile-requests.schema.js";

export class ProfileRequestService {
  constructor(
    private readonly employees: EmployeeService = employeeService,
    private readonly notifications: NotificationService = notificationService,
    private readonly audit: AuditLogService = auditLogService,
  ) {}

  async list(me: Actor, query: PaginationQuery) {
    const { page, limit, offset } = toOffsetLimit(query);
    const { field, direction } = parseSort(
      query.sort,
      ["id", "created", "status"] as const,
      "created",
      "DESC",
    );
    const scopeWhere = ownedEmployeeScope(me);
    const searchWhere = query.q
      ? {
          [Op.or]: [
            { status: { [Op.iLike]: `%${query.q}%` } },
            { note: { [Op.iLike]: `%${query.q}%` } },
          ],
        }
      : {};

    const { rows, count } = await Change.findAndCountAll({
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

  async submit(me: Actor, employeeId: number, after: ContactBody) {
    check(me.employee === employeeId);
    return db.transaction(async (transaction) => {
      const person = await this.employees.lockEmployee(employeeId, transaction);
      const before = { phone: person.phone, bio: person.bio };
      check(
        before.phone !== after.phone || before.bio !== after.bio,
        "No profile changes were provided.",
        400,
        ERROR_CODES.NO_PROFILE_CHANGES,
      );
      check(
        !(await Change.count({
          where: { employee: employeeId, status: "pending" },
          transaction,
        })),
        "A pending profile change request already exists.",
        409,
        ERROR_CODES.PENDING_REQUEST_EXISTS,
      );
      const row = await Change.create(
        {
          employee: employeeId,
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
            where: { role: { [Op.lte]: EIMS_ROLE_IDS.HR_ADMIN } },
          },
        ],
        transaction,
      });

      await this.notifications.createBulk(
        staff.map((u) => u.id),
        `${person.name} mengajukan perubahan profil.`,
        "approvals",
        transaction,
      );
      await this.audit.record(
        me,
        "Mengajukan pembaruan profil",
        employeeId,
        transaction,
      );
      return { id: row.id };
    });
  }

  async review(
    me: Actor,
    employeeId: number,
    requestId: number,
    input: ReviewBody,
  ) {
    check(isHrOrAdmin(me));
    const { approve, note } = input;
    check(
      approve || note,
      "A rejection note is required when declining a request.",
      400,
      ERROR_CODES.REJECTION_NOTE_REQUIRED,
    );
    return db.transaction(async (transaction) => {
      const person = await this.employees.lockEmployee(employeeId, transaction);
      const row = await Change.findOne({
        where: { id: requestId, employee: employeeId },
        transaction,
        lock: transaction.LOCK.UPDATE,
      });
      check(row, "Change request not found.", 404, ERROR_CODES.NOT_FOUND);
      check(
        row.status === "pending",
        "Change request has already been reviewed.",
        409,
        ERROR_CODES.REQUEST_ALREADY_REVIEWED,
      );
      if (approve) {
        const previous = contactBodySchema.partial().parse(row.before);
        check(
          (Object.keys(previous) as (keyof typeof previous)[]).every(
            (k) => person[k] === previous[k],
          ),
          "Employee profile changed since the request was created.",
          409,
          ERROR_CODES.PROFILE_CHANGED_CONFLICT,
        );
        await person.update(contactBodySchema.partial().parse(row.after), {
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
      await this.notifications.create(
        row.author,
        "Pengajuan profil Anda " +
          (approve ? "disetujui." : "ditolak. " + note),
        "approvals",
        transaction,
      );
      await this.audit.record(
        me,
        approve ? "Menyetujui perubahan profil" : "Menolak perubahan profil",
        employeeId,
        transaction,
      );
      return { status: row.status };
    });
  }
}

export const profileRequestService = new ProfileRequestService();
