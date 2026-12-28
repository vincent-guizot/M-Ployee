import { Op, type Transaction } from "sequelize";
import {
  buildPagination,
  parseSort,
  toOffsetLimit,
  type PaginationQuery,
} from "../../common/pagination/pagination.js";
import { Notification } from "../../database/models/index.js";
import type { Actor } from "../../types/index.js";

export class NotificationService {
  async list(actor: Actor, query: PaginationQuery) {
    const { page, limit, offset } = toOffsetLimit(query);
    const { field, direction } = parseSort(
      query.sort,
      ["id", "created", "seen"] as const,
      "created",
      "DESC",
    );
    const searchWhere = query.q
      ? { message: { [Op.iLike]: `%${query.q}%` } }
      : {};

    const { rows, count } = await Notification.findAndCountAll({
      where: { recipient: actor.id, ...searchWhere },
      order: [[field, direction]],
      limit,
      offset,
    });

    return {
      items: rows,
      pagination: buildPagination(page, limit, count),
    };
  }

  async markAllSeen(actor: Actor) {
    const [count] = await Notification.update(
      { seen: true },
      { where: { recipient: actor.id, seen: false } },
    );
    return { count };
  }

  create(
    recipient: number,
    message: string,
    target: string | null,
    transaction: Transaction,
  ) {
    return Notification.create(
      {
        recipient,
        message,
        target,
        created: new Date(),
        seen: false,
      },
      { transaction },
    );
  }

  createBulk(
    recipients: number[],
    message: string,
    target: string | null,
    transaction: Transaction,
  ) {
    const now = new Date();
    return Notification.bulkCreate(
      recipients.map((recipient) => ({
        recipient,
        message,
        target,
        created: now,
        seen: false,
      })),
      { transaction },
    );
  }
}

export const notificationService = new NotificationService();
