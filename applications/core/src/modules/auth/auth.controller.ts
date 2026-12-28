import type { Request, Response } from "express";
import { sendSuccess } from "../../common/contract/response.js";
import type { LoginBody, RefreshBody } from "./auth.schema.js";
import type { AuthService} from "./auth.service.js";
import { authService } from "./auth.service.js";

export class AuthController {
  constructor(private readonly service: AuthService = authService) {}

  login = async (req: Request, res: Response) => {
    const result = await this.service.login(req.valid.body as LoginBody);
    sendSuccess(res, result, "Authenticated");
  };

  refresh = async (req: Request, res: Response) => {
    const result = await this.service.refresh(req.valid.body as RefreshBody);
    sendSuccess(res, result, "Token refreshed");
  };

  me = async (req: Request, res: Response) => {
    const profile = await this.service.getCurrentUser(req.user!.id);
    sendSuccess(res, profile, "OK");
  };

  logout = async (req: Request, res: Response) => {
    const body = (req.valid?.body ?? req.body ?? {}) as {
      refreshToken?: string;
    };
    await this.service.logout({
      userId: req.user?.id,
      refreshToken:
        typeof body.refreshToken === "string" ? body.refreshToken : undefined,
    });
    sendSuccess(res, null, "Signed out");
  };
}

export const authController = new AuthController();
