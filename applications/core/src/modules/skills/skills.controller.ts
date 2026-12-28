import type { Request, Response } from "express";
import {
  sendDeleted,
  sendPaginated,
  sendSuccess,
} from "../../common/contract/response.js";
import type { PaginationQuery } from "../../common/pagination/pagination.js";
import type { SkillBody } from "./skills.schema.js";
import type { SkillService} from "./skills.service.js";
import { skillService } from "./skills.service.js";

export class SkillController {
  constructor(private readonly service: SkillService = skillService) {}

  list = async (req: Request, res: Response) => {
    const result = await this.service.listCatalog(
      req.valid.query as PaginationQuery,
    );
    sendPaginated(res, result.items, result.pagination);
  };

  upsert = async (req: Request, res: Response) => {
    const { employee } = req.valid.params as { employee: number };
    const result = await this.service.upsertForEmployee(
      res.locals.actor,
      employee,
      req.valid.body as SkillBody,
    );
    sendSuccess(res, result, "Competency saved");
  };

  verify = async (req: Request, res: Response) => {
    const { employee, id } = req.valid.params as {
      employee: number;
      id: number;
    };
    const result = await this.service.verify(res.locals.actor, employee, id);
    sendSuccess(res, result, "Competency verified");
  };

  remove = async (req: Request, res: Response) => {
    const { employee, id } = req.valid.params as {
      employee: number;
      id: number;
    };
    await this.service.remove(res.locals.actor, employee, id);
    sendDeleted(res);
  };
}

export const skillController = new SkillController();
