import { Router } from "express";
import { authenticate } from "../../common/middlewares/auth.js";
import { asyncHandler } from "../../common/middlewares/validate.js";
import { workspaceController } from "./workspace.controller.js";

export const workspaceRouter = Router();

workspaceRouter.get("/", authenticate, asyncHandler(workspaceController.load));
