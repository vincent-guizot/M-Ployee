import type { Request, Response } from "express";
import {
  sendCreated,
  sendDeleted,
  sendPaginated,
  sendSuccess,
} from "../../common/contract/response.js";
import type { PaginationQuery } from "../../common/pagination/pagination.js";
import type { DocumentService} from "./documents.service.js";
import { documentService } from "./documents.service.js";

export class DocumentController {
  constructor(private readonly service: DocumentService = documentService) {}

  list = async (req: Request, res: Response) => {
    const result = await this.service.list(
      res.locals.actor,
      req.valid.query as PaginationQuery,
    );
    sendPaginated(res, result.items, result.pagination);
  };

  downloadDocument = async (req: Request, res: Response) => {
    const { id } = req.valid.params as { id: number };
    const file = await this.service.readBinary(res.locals.actor, id, false);
    const mode = req.query.download ? "attachment" : "inline";
    const encoded = encodeURIComponent(file.name).replace(
      /['()*]/g,
      (c) => "%" + c.charCodeAt(0).toString(16),
    );
    res
      .set({
        "Content-Security-Policy": "sandbox; default-src 'none'",
        "Content-Type": file.type,
        "Content-Disposition": `${mode}; filename*=UTF-8''${encoded}`,
      })
      .send(file.bytes);
  };

  downloadPhoto = async (req: Request, res: Response) => {
    const { id } = req.valid.params as { id: number };
    const file = await this.service.readBinary(res.locals.actor, id, true);
    res
      .set({
        "Content-Security-Policy": "sandbox; default-src 'none'",
        "Content-Type": file.type,
        "Content-Disposition": `inline; filename="portrait"`,
      })
      .send(file.bytes);
  };

  uploadPhoto = async (req: Request, res: Response) => {
    const { employee } = req.valid.params as { employee: number };
    const result = await this.service.upload(
      res.locals.actor,
      employee,
      req.file,
      (req.body ?? {}) as Record<string, unknown>,
      true,
    );
    sendCreated(res, result, "Photo uploaded");
  };

  uploadDocument = async (req: Request, res: Response) => {
    const { employee } = req.valid.params as { employee: number };
    const result = await this.service.upload(
      res.locals.actor,
      employee,
      req.file,
      (req.body ?? {}) as Record<string, unknown>,
      false,
    );
    sendCreated(res, result, "Document uploaded");
  };

  verifyDocument = async (req: Request, res: Response) => {
    const { employee, id } = req.valid.params as {
      employee: number;
      id: number;
    };
    const result = await this.service.verify(res.locals.actor, employee, id);
    sendSuccess(res, result, "Document verified");
  };

  deleteDocument = async (req: Request, res: Response) => {
    const { employee, id } = req.valid.params as {
      employee: number;
      id: number;
    };
    await this.service.remove(res.locals.actor, employee, id);
    sendDeleted(res);
  };
}

export const documentController = new DocumentController();
