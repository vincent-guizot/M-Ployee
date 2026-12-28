import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { AppError } from "../../common/contract/response.js";
import {
  authenticate,
  optionalAuthenticate,
} from "../../common/middlewares/auth.js";
import { asyncHandler, validate } from "../../common/middlewares/validate.js";
import { ERROR_CODES } from "../../constants/index.js";
import { authController } from "./auth.controller.js";
import {
  loginBodySchema,
  logoutBodySchema,
  refreshBodySchema,
} from "./auth.schema.js";

export const authRouter = Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 20,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  handler: (_req, _res, next) => {
    next(
      new AppError(
        "Too many failed sign-in attempts. Please try again later.",
        429,
        ERROR_CODES.RATE_LIMITED,
      ),
    );
  },
});

authRouter.post(
  "/login",
  loginLimiter,
  validate(loginBodySchema, "body"),
  asyncHandler(authController.login),
);

authRouter.post(
  "/refresh",
  validate(refreshBodySchema, "body"),
  asyncHandler(authController.refresh),
);

authRouter.post(
  "/logout",
  optionalAuthenticate,
  validate(logoutBodySchema, "body"),
  asyncHandler(authController.logout),
);

authRouter.get("/me", authenticate, asyncHandler(authController.me));
