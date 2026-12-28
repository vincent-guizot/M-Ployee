import { Router } from "express";
import { authenticate } from "../../common/middlewares/auth.js";
import { asyncHandler, validate } from "../../common/middlewares/validate.js";
import { paginationQuerySchema } from "../../common/pagination/pagination.js";
import { skillController } from "./skills.controller.js";
import {
  employeeIdParamSchema,
  employeeRecordParamSchema,
  skillBodySchema,
} from "./skills.schema.js";

export const skillsRouter = Router();
skillsRouter.get(
  "/",
  authenticate,
  validate(paginationQuerySchema, "query"),
  asyncHandler(skillController.list),
);

export const employeeSkillsRouter = Router({ mergeParams: true });
employeeSkillsRouter.put(
  "/:employee/skills",
  validate(employeeIdParamSchema, "params"),
  validate(skillBodySchema, "body"),
  asyncHandler(skillController.upsert),
);
employeeSkillsRouter.patch(
  "/:employee/skills/:id/verify",
  validate(employeeRecordParamSchema, "params"),
  asyncHandler(skillController.verify),
);
employeeSkillsRouter.delete(
  "/:employee/skills/:id",
  validate(employeeRecordParamSchema, "params"),
  asyncHandler(skillController.remove),
);
