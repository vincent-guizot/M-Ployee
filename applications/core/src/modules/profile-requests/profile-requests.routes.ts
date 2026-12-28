import { Router, type RequestHandler } from "express";
import { check } from "../../common/contract/response.js";
import { authenticate } from "../../common/middlewares/auth.js";
import { asyncHandler, validate } from "../../common/middlewares/validate.js";
import { paginationQuerySchema } from "../../common/pagination/pagination.js";
import { isHrOrAdmin } from "../../common/scope/index.js";
import { profileRequestController } from "./profile-requests.controller.js";
import {
  contactBodySchema,
  employeeIdParamSchema,
  employeeRecordParamSchema,
  reviewBodySchema,
} from "./profile-requests.schema.js";

const requireHrOrAdminGuard: RequestHandler = (_req, res, next) => {
  try {
    check(isHrOrAdmin(res.locals.actor));
    next();
  } catch (err) {
    next(err);
  }
};

export const profileRequestsRouter = Router();
profileRequestsRouter.get(
  "/",
  authenticate,
  validate(paginationQuerySchema, "query"),
  asyncHandler(profileRequestController.list),
);

export const employeeProfileRequestsRouter = Router({ mergeParams: true });
employeeProfileRequestsRouter.post(
  "/:employee/requests",
  validate(employeeIdParamSchema, "params"),
  validate(contactBodySchema, "body"),
  asyncHandler(profileRequestController.submit),
);
employeeProfileRequestsRouter.patch(
  "/:employee/requests/:id",
  requireHrOrAdminGuard,
  validate(employeeRecordParamSchema, "params"),
  validate(reviewBodySchema, "body"),
  asyncHandler(profileRequestController.review),
);
