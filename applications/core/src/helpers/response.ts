import type { Response } from "express";
export interface ApiResult<T> {
  success: boolean;
  message: string;
  data: T | null;
  error: { code: string; fields?: string[] } | null;
  requestId: string;
}
export function ok<T>(
  res: Response,
  data: T,
  message = "Berhasil",
  status = 200,
) {
  return res
    .status(status)
    .json({
      success: true,
      message,
      data,
      error: null,
      requestId: res.locals.requestId,
    } satisfies ApiResult<T>);
}
export class Issue extends Error {
  constructor(
    message: string,
    public status = 400,
    public code = "INVALID_INPUT",
  ) {
    super(message);
  }
}
export function check(
  condition: unknown,
  message = "Anda tidak memiliki izin untuk tindakan ini.",
  status = 403,
): asserts condition {
  if (!condition)
    throw new Issue(
      message,
      status,
      (
        {
          400: "INVALID_INPUT",
          403: "FORBIDDEN",
          401: "UNAUTHORIZED",
          404: "NOT_FOUND",
          409: "CONFLICT",
          413: "TOO_LARGE",
        } as Record<number, string>
      )[status],
    );
}
