import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

const SAFE_HEADER_ID = /^[A-Za-z0-9._-]{4,128}$/;

export const requestIdMiddleware: RequestHandler = (req, res, next) => {
  const incoming = req.get("x-request-id")?.trim();
  const id =
    incoming && SAFE_HEADER_ID.test(incoming)
      ? incoming
      : `req_${randomUUID()}`;
  req.requestId = id;
  res.locals.requestId = id;
  res.setHeader("X-Request-Id", id);
  res.setHeader("Cache-Control", "private, no-store");
  next();
};
