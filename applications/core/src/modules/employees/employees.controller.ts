import type { Request, Response } from "express";
import {
  sendCreated,
  sendPaginated,
  sendSuccess,
} from "../../common/contract/response.js";
import type { PaginationQuery } from "../../common/pagination/pagination.js";
import type { AccessBody, EmployeeBody } from "./employees.schema.js";
import type { EmployeeService} from "./employees.service.js";
import { employeeService } from "./employees.service.js";

export class EmployeeController {
  constructor(private readonly service: EmployeeService = employeeService) {}

  list = async (req: Request, res: Response) => {
    const result = await this.service.list(
      res.locals.actor,
      req.valid.query as PaginationQuery,
    );
    sendPaginated(res, result.items, result.pagination);
  };

  getById = async (req: Request, res: Response) => {
    const { employee } = req.valid.params as { employee: number };
    const item = await this.service.getById(res.locals.actor, employee);
    sendSuccess(res, item);
  };

  create = async (req: Request, res: Response) => {
    const result = await this.service.save(
      res.locals.actor,
      null,
      req.valid.body as EmployeeBody,
    );
    sendCreated(res, result, "Employee created");
  };

  update = async (req: Request, res: Response) => {
    const { employee } = req.valid.params as { employee: number };
    const result = await this.service.save(
      res.locals.actor,
      employee,
      req.valid.body as EmployeeBody,
    );
    sendSuccess(res, result, "Employee updated");
  };

  archive = async (req: Request, res: Response) => {
    const { employee } = req.valid.params as { employee: number };
    const result = await this.service.archive(res.locals.actor, employee);
    sendSuccess(res, result, "Employee status updated");
  };

  updateAccess = async (req: Request, res: Response) => {
    const { employee } = req.valid.params as { employee: number };
    const result = await this.service.updateAccess(
      res.locals.actor,
      employee,
      req.valid.body as AccessBody,
    );
    sendSuccess(res, result, "Account access updated");
  };
}

export const employeeController = new EmployeeController();
