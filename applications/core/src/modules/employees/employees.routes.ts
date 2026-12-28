import { Router, type RequestHandler } from "express";
import { check } from "../../common/contract/response.js";
import { authenticate } from "../../common/middlewares/auth.js";
import { asyncHandler, validate } from "../../common/middlewares/validate.js";
import { paginationQuerySchema } from "../../common/pagination/pagination.js";
import { isHrOrAdmin, isSuperAdmin } from "../../common/scope/index.js";
import { employeeDocumentsRouter } from "../documents/documents.routes.js";
import { employeeProfileDetailsRouter } from "../profile-details/profile-details.routes.js";
import { employeeProfileRequestsRouter } from "../profile-requests/profile-requests.routes.js";
import { employeeSkillsRouter } from "../skills/skills.routes.js";
import { employeeController } from "./employees.controller.js";
import {
  accessBodySchema,
  employeeBodySchema,
  employeeIdParamSchema,
} from "./employees.schema.js";

export const employeesRouter = Router();

const requireHrOrAdminGuard: RequestHandler = (_req, res, next) => {
  try {
    check(isHrOrAdmin(res.locals.actor));
    next();
  } catch (err) {
    next(err);
  }
};

const requireSuperAdminGuard: RequestHandler = (_req, res, next) => {
  try {
    check(isSuperAdmin(res.locals.actor));
    next();
  } catch (err) {
    next(err);
  }
};

employeesRouter.use(authenticate);

// Nested per-table employee sub-routers (mounted before /:employee to avoid shadowing /:id/photo)
employeesRouter.use("/", employeeDocumentsRouter);
employeesRouter.use("/", employeeProfileRequestsRouter);
employeesRouter.use("/", employeeProfileDetailsRouter);
employeesRouter.use("/", employeeSkillsRouter);

employeesRouter.get(
  "/",
  validate(paginationQuerySchema, "query"),
  asyncHandler(employeeController.list),
);

employeesRouter.get(
  "/:employee",
  validate(employeeIdParamSchema, "params"),
  asyncHandler(employeeController.getById),
);

employeesRouter.post(
  "/",
  requireHrOrAdminGuard,
  validate(employeeBodySchema, "body"),
  asyncHandler(employeeController.create),
);

employeesRouter.put(
  "/:employee",
  requireHrOrAdminGuard,
  validate(employeeIdParamSchema, "params"),
  validate(employeeBodySchema, "body"),
  asyncHandler(employeeController.update),
);

employeesRouter.patch(
  "/:employee",
  requireHrOrAdminGuard,
  validate(employeeIdParamSchema, "params"),
  validate(employeeBodySchema, "body"),
  asyncHandler(employeeController.update),
);

employeesRouter.patch(
  "/:employee/archive",
  requireHrOrAdminGuard,
  validate(employeeIdParamSchema, "params"),
  asyncHandler(employeeController.archive),
);

employeesRouter.put(
  "/:employee/access",
  requireSuperAdminGuard,
  validate(employeeIdParamSchema, "params"),
  validate(accessBodySchema, "body"),
  asyncHandler(employeeController.updateAccess),
);

employeesRouter.patch(
  "/:employee/access",
  requireSuperAdminGuard,
  validate(employeeIdParamSchema, "params"),
  validate(accessBodySchema, "body"),
  asyncHandler(employeeController.updateAccess),
);
