import type { Request, Response } from "express";
import { id } from "../helpers/schema";
import { ok } from "../helpers/response";
import { ProfileService } from "../services/ProfileService";
export class ProfileController {
  static async request(req: Request, res: Response) {
    ok(
      res,
      await ProfileService.request(
        res.locals.actor,
        id.parse(req.params.employee),
        req.body,
      ),
      "Pengajuan dibuat",
      201,
    );
  }
  static async review(req: Request, res: Response) {
    ok(
      res,
      await ProfileService.review(
        res.locals.actor,
        id.parse(req.params.employee),
        id.parse(req.params.id),
        req.body,
      ),
    );
  }
  static async detail(req: Request, res: Response) {
    ok(
      res,
      await ProfileService.detail(
        res.locals.actor,
        id.parse(req.params.employee),
        req.params.table,
        req.body,
        req.params.id ? id.parse(req.params.id) : undefined,
      ),
    );
  }
  static async skill(req: Request, res: Response) {
    ok(
      res,
      await ProfileService.skill(
        res.locals.actor,
        id.parse(req.params.employee),
        req.body,
      ),
    );
  }
  static async changeSkill(req: Request, res: Response) {
    ok(
      res,
      await ProfileService.changeSkill(
        res.locals.actor,
        id.parse(req.params.employee),
        id.parse(req.params.id),
        req.method === "PATCH",
      ),
    );
  }
}
