import type { Request, Response } from "express";
import {
  sendCreated,
  sendPaginated,
  sendSuccess,
} from "../../common/contract/response.js";
import type { PaginationQuery } from "../../common/pagination/pagination.js";
import type { ContactBody } from "../employees/employees.schema.js";
import type { ReviewBody } from "./profile-requests.schema.js";
import type {
  ProfileRequestService} from "./profile-requests.service.js";
import {
  profileRequestService,
} from "./profile-requests.service.js";

export class ProfileRequestController {
  constructor(
    private readonly service: ProfileRequestService = profileRequestService,
  ) {}

  list = async (req: Request, res: Response) => {
    const result = await this.service.list(
      res.locals.actor,
      req.valid.query as PaginationQuery,
    );
    sendPaginated(res, result.items, result.pagination);
  };

  submit = async (req: Request, res: Response) => {
    const { employee } = req.valid.params as { employee: number };
    const result = await this.service.submit(
      res.locals.actor,
      employee,
      req.valid.body as ContactBody,
    );
    sendCreated(res, result, "Profile change request submitted");
  };

  review = async (req: Request, res: Response) => {
    const { employee, id } = req.valid.params as {
      employee: number;
      id: number;
    };
    const result = await this.service.review(
      res.locals.actor,
      employee,
      id,
      req.valid.body as ReviewBody,
    );
    sendSuccess(res, result, "Profile change request reviewed");
  };
}

export const profileRequestController = new ProfileRequestController();
