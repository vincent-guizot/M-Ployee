import type { Request, Response } from "express";
import { id } from "../helpers/schema";
import { ok } from "../helpers/response";
import { EmployeeService } from "../services/EmployeeService";
export class EmployeeController {
  static async save(req: Request, res: Response) {
    const target = req.params.employee ? id.parse(req.params.employee) : null;
    ok(
      res,
      await EmployeeService.save(res.locals.actor, target, req.body),
      "Profil disimpan",
      target ? 200 : 201,
    );
  }
  static async archive(req: Request, res: Response) {
    ok(
      res,
      await EmployeeService.archive(
        res.locals.actor,
        id.parse(req.params.employee),
      ),
    );
  }
  static async access(req: Request, res: Response) {
    ok(
      res,
      await EmployeeService.access(
        res.locals.actor,
        id.parse(req.params.employee),
        req.body,
      ),
    );
  }
}
