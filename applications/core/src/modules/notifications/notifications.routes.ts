import { Router } from "express";
import { authenticate } from "../../common/middlewares/auth.js";
import { asyncHandler, validate } from "../../common/middlewares/validate.js";
import { paginationQuerySchema } from "../../common/pagination/pagination.js";
import { notificationController } from "./notifications.controller.js";

export const notificationsRouter = Router();

notificationsRouter.use(authenticate);
notificationsRouter.get(
  "/",
  validate(paginationQuerySchema, "query"),
  asyncHandler(notificationController.list),
);
notificationsRouter.patch(
  "/seen",
  asyncHandler(notificationController.markSeen),
);
