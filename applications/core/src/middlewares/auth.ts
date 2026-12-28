import type { Request, RequestHandler } from "express";
import { env } from "../config/env";
import { check } from "../helpers/response";
import { AuthService } from "../services/AuthService";
export const cookieName = "mployee_session";
export const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
export const token = (req: Request) =>
  req.headers.cookie
    ?.split(/;\s*/)
    .find((c) => c.startsWith(cookieName + "="))
    ?.slice(cookieName.length + 1);
export const protect: RequestHandler = async (req, res, next) => {
  res.locals.actor = await AuthService.identify(token(req));
  next();
};
export const checkOrigin: RequestHandler = (req, _res, next) => {
  if (!["GET", "HEAD", "OPTIONS"].includes(req.method)) {
    check(req.get("x-mployee") === "1", "Header aplikasi tidak valid.");
    const origin = req.get("origin");
    const origins = [new URL(env.APP_ORIGIN).origin];
    if (env.NODE_ENV === "development")
      origins.push(
        "http://localhost:" + env.PORT,
        "http://127.0.0.1:" + env.PORT,
        "http://127.0.0.1:5173",
      );
    check(!origin || origins.includes(origin), "Origin tidak diizinkan.");
  }
  next();
};
