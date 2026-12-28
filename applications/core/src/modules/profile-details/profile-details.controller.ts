import type { Request, Response } from "express";
import { sendCreated, sendDeleted } from "../../common/contract/response.js";
import type { DetailKey } from "../../constants/index.js";
import type { DetailBody } from "./profile-details.schema.js";
import type {
  ProfileDetailService} from "./profile-details.service.js";
import {
  profileDetailService,
} from "./profile-details.service.js";

export class ProfileDetailController {
  constructor(
    private readonly service: ProfileDetailService = profileDetailService,
  ) {}

  create = async (req: Request, res: Response) => {
    const { employee, table } = req.valid.params as {
      employee: number;
      table: DetailKey;
    };
    const result = await this.service.create(
      res.locals.actor,
      employee,
      table,
      req.valid.body as DetailBody,
    );
    sendCreated(res, result, "Profile record created");
  };

  remove = async (req: Request, res: Response) => {
    const { employee, table, id } = req.valid.params as {
      employee: number;
      table: DetailKey;
      id: number;
    };
    await this.service.remove(res.locals.actor, employee, table, id);
    sendDeleted(res);
  };
}

export const profileDetailController = new ProfileDetailController();
