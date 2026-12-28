import type { Response } from "express";
import { ERROR_CODES, type ErrorCode } from "../../constants/index.js";
import type {
  ApiEnvelope,
  ErrorDetail,
  PaginationMeta,
  ResponseMeta,
} from "../../types/index.js";

export class AppError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly details?: ErrorDetail[];

  constructor(
    message: string,
    status = 400,
    code: ErrorCode = ERROR_CODES.BAD_REQUEST,
    details?: ErrorDetail[],
  ) {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

const DEFAULT_STATUS_CODES: Record<number, ErrorCode> = {
  400: ERROR_CODES.BAD_REQUEST,
  401: ERROR_CODES.UNAUTHORIZED,
  403: ERROR_CODES.FORBIDDEN,
  404: ERROR_CODES.NOT_FOUND,
  409: ERROR_CODES.CONFLICT,
  413: ERROR_CODES.PAYLOAD_TOO_LARGE,
  422: ERROR_CODES.UNPROCESSABLE,
  429: ERROR_CODES.RATE_LIMITED,
  500: ERROR_CODES.INTERNAL_ERROR,
};

export function check(
  condition: unknown,
  message = "You do not have permission to perform this action.",
  status = 403,
  code?: ErrorCode,
): asserts condition {
  if (!condition) {
    throw new AppError(
      message,
      status,
      code ?? DEFAULT_STATUS_CODES[status] ?? ERROR_CODES.BAD_REQUEST,
    );
  }
}

function getRequestId(res: Response): string {
  return res.locals.requestId || String(res.getHeader("X-Request-Id") || "");
}

export function sendSuccess<T>(
  res: Response,
  data: T,
  message = "OK",
  status = 200,
  meta: ResponseMeta | null = null,
) {
  const payload: ApiEnvelope<T> = {
    success: true,
    message,
    data,
    meta,
    error: null,
    requestId: getRequestId(res),
  };
  return res.status(status).json(payload);
}

export function sendCreated<T>(res: Response, data: T, message = "Created") {
  return sendSuccess(res, data, message, 201, null);
}

export function sendDeleted(res: Response, message = "Deleted") {
  return sendSuccess<null>(res, null, message, 200, null);
}

export function sendPaginated<T>(
  res: Response,
  items: T[],
  pagination: PaginationMeta,
  message = "OK",
) {
  return sendSuccess(res, items, message, 200, { pagination });
}

export function sendError(
  res: Response,
  status: number,
  code: ErrorCode,
  message: string,
  details?: ErrorDetail[],
) {
  const payload: ApiEnvelope<never> = {
    success: false,
    message,
    data: null,
    meta: null,
    error: details && details.length > 0 ? { code, details } : { code },
    requestId: getRequestId(res),
  };
  return res.status(status).json(payload);
}
