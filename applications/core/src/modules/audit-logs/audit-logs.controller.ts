import type { Request, Response } from "express";
import { sendPaginated } from "../../common/contract/response.js";
import type { PaginationQuery } from "../../common/pagination/pagination.js";
import type { AuditLogService} from "./audit-logs.service.js";
import { auditLogService } from "./audit-logs.service.js";

export class AuditLogController {
  constructor(private readonly service: AuditLogService = auditLogService) {}

  list = async (req: Request, res: Response) => {
    const result = await this.service.list(
      res.locals.actor,
      req.valid.query as PaginationQuery,
    );
    sendPaginated(res, result.items, result.pagination);
  };
}

export const auditLogController = new AuditLogController();
