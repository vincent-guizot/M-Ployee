import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny } from "zod";

export type ValidateTarget = "body" | "query" | "params";

export function validate(
  schema: ZodTypeAny,
  where: ValidateTarget = "body",
): RequestHandler {
  return (req, _res, next) => {
    try {
      if (!req.valid) {
        req.valid = {};
      }
      const parsed = schema.parse(req[where]);
      req.valid[where] = parsed;
      next();
    } catch (err) {
      next(err);
    }
  };
}

export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown> | unknown,
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}
