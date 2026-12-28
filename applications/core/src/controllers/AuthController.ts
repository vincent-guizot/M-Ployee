import type { Request, Response } from "express";
import { AuthService } from "../services/AuthService";
import { ok } from "../helpers/response";
import { cookieName, cookieOptions, token } from "../middlewares/auth";
export class AuthController {
  static async login(req: Request, res: Response) {
    const { token, expires } = await AuthService.login(req.body);
    res.cookie(cookieName, token, { ...cookieOptions, expires });
    ok(res, { expires }, "Berhasil masuk.");
  }
  static async logout(req: Request, res: Response) {
    const current = token(req);
    if (current) await AuthService.logout(current);
    res.clearCookie(cookieName, cookieOptions);
    ok(res, null, "Berhasil keluar.");
  }
}
