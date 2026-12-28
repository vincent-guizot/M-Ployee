import type { ErrorRequestHandler, RequestHandler } from "express";
import { MulterError } from "multer";
import {
  ForeignKeyConstraintError,
  UniqueConstraintError,
  ValidationError as SequelizeValidationError,
} from "sequelize";
import { ZodError } from "zod";
import { ERROR_CODES } from "../../constants/index.js";
import { AppError, sendError } from "../contract/response.js";

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(
    new AppError(
      "The requested endpoint was not found.",
      404,
      ERROR_CODES.NOT_FOUND,
    ),
  );
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof AppError) {
    sendError(res, err.status, err.code, err.message, err.details);
    return;
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join(".") || "body",
      message: issue.message,
    }));
    sendError(
      res,
      400,
      ERROR_CODES.VALIDATION_ERROR,
      "Validation failed",
      details,
    );
    return;
  }

  if (err instanceof UniqueConstraintError) {
    const details = (err.errors || []).map((item) => ({
      path: item.path || "resource",
      message: "Value must be unique",
    }));
    sendError(
      res,
      409,
      ERROR_CODES.CONFLICT,
      "Resource already exists",
      details.length > 0 ? details : undefined,
    );
    return;
  }

  if (err instanceof ForeignKeyConstraintError) {
    sendError(
      res,
      422,
      ERROR_CODES.UNPROCESSABLE,
      "Referenced record does not exist",
    );
    return;
  }

  if (err instanceof SequelizeValidationError) {
    const details = (err.errors || []).map((item) => ({
      path: item.path || "resource",
      message: item.message,
    }));
    sendError(
      res,
      400,
      ERROR_CODES.VALIDATION_ERROR,
      "Database validation failed",
      details,
    );
    return;
  }

  if (
    err instanceof MulterError ||
    (typeof err === "object" &&
      err !== null &&
      "status" in err &&
      (err as { status?: number }).status === 413)
  ) {
    sendError(
      res,
      413,
      ERROR_CODES.PAYLOAD_TOO_LARGE,
      "Upload size exceeds the 5 MB limit",
    );
    return;
  }

  if (
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    (err as { status?: number }).status === 400
  ) {
    sendError(res, 400, ERROR_CODES.BAD_REQUEST, "Malformed request payload");
    return;
  }

  const errName = err instanceof Error ? err.name : "UnknownError";
  console.error(res.locals.requestId, errName);
  sendError(
    res,
    500,
    ERROR_CODES.INTERNAL_ERROR,
    "An unexpected internal error occurred",
  );
};
