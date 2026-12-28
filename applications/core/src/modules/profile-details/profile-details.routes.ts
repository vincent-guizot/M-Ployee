import { Router } from "express";
import { asyncHandler, validate } from "../../common/middlewares/validate.js";
import { profileDetailController } from "./profile-details.controller.js";
import {
  detailBodySchema,
  detailCollectionParamSchema,
  detailItemParamSchema,
} from "./profile-details.schema.js";

export const employeeProfileDetailsRouter = Router({ mergeParams: true });

employeeProfileDetailsRouter.post(
  "/:employee/details/:table",
  validate(detailCollectionParamSchema, "params"),
  validate(detailBodySchema, "body"),
  asyncHandler(profileDetailController.create),
);

employeeProfileDetailsRouter.delete(
  "/:employee/details/:table/:id",
  validate(detailItemParamSchema, "params"),
  asyncHandler(profileDetailController.remove),
);
