import type { Request, Response } from "express";
import { WorkspaceService } from "../services/WorkspaceService";
import { Notification } from "../models";
import { ok } from "../helpers/response";
export class WorkspaceController {
  static async load(_req: Request, res: Response) {
    ok(res, await WorkspaceService.load(res.locals.actor));
  }
  static async seen(_req: Request, res: Response) {
    const [count] = await Notification.update(
      { seen: true },
      { where: { recipient: res.locals.actor.id, seen: false } },
    );
    ok(res, { count });
  }
}
