import { Router } from "express";
import { authenticate, requireRoles } from "../../common/middlewares/auth.js";
import { asyncHandler, validate } from "../../common/middlewares/validate.js";
import { paginationQuerySchema } from "../../common/pagination/pagination.js";
import { ROLES } from "../../constants/index.js";
import { auditLogController } from "./audit-logs.controller.js";

export const auditLogsRouter = Router();

auditLogsRouter.get(
  "/",
  authenticate,
  requireRoles([ROLES.ADMIN]),
  validate(paginationQuerySchema, "query"),
  asyncHandler(auditLogController.list),
);
