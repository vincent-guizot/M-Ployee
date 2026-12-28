import type { Request, Response } from "express";
import { sendSuccess } from "../../common/contract/response.js";
import type { WorkspaceService} from "./workspace.service.js";
import { workspaceService } from "./workspace.service.js";

export class WorkspaceController {
  constructor(private readonly service: WorkspaceService = workspaceService) {}

  load = async (_req: Request, res: Response) => {
    const snapshot = await this.service.loadSnapshot(res.locals.actor);
    sendSuccess(res, snapshot, "OK");
  };
}

export const workspaceController = new WorkspaceController();
