import type { Request, Response } from "express";
import {
  sendPaginated,
  sendSuccess,
} from "../../common/contract/response.js";
import type { PaginationQuery } from "../../common/pagination/pagination.js";
import type {
  NotificationService} from "./notifications.service.js";
import {
  notificationService,
} from "./notifications.service.js";

export class NotificationController {
  constructor(
    private readonly service: NotificationService = notificationService,
  ) {}

  list = async (req: Request, res: Response) => {
    const result = await this.service.list(
      res.locals.actor,
      req.valid.query as PaginationQuery,
    );
    sendPaginated(res, result.items, result.pagination);
  };

  markSeen = async (_req: Request, res: Response) => {
    const result = await this.service.markAllSeen(res.locals.actor);
    sendSuccess(res, result, "Notifications marked as seen");
  };
}

export const notificationController = new NotificationController();
