import type { Request, Response } from "express";
import { DocumentService } from "../services/DocumentService";
import { id } from "../helpers/schema";
import { ok } from "../helpers/response";
export class DocumentController {
  static async download(req: Request, res: Response) {
    const file = await DocumentService.read(
      res.locals.actor,
      id.parse(req.params.id),
      req.path.endsWith("/photo"),
    );
    const mode = req.query.download ? "attachment" : "inline";
    res
      .set({
        "Content-Security-Policy": "sandbox; default-src 'none'",
        "Content-Type": file.type,
        "Content-Disposition":
          mode +
          "; filename*=UTF-8''" +
          encodeURIComponent(file.name).replace(
            /['()*]/g,
            (c) => "%" + c.charCodeAt(0).toString(16),
          ),
      })
      .send(file.bytes);
  }
  static async upload(req: Request, res: Response) {
    ok(
      res,
      await DocumentService.upload(
        res.locals.actor,
        id.parse(req.params.employee),
        req.file,
        req.body,
        req.path.endsWith("/photo"),
      ),
      "Berkas disimpan",
      201,
    );
  }
  static async update(req: Request, res: Response) {
    ok(
      res,
      await DocumentService.update(
        res.locals.actor,
        id.parse(req.params.employee),
        id.parse(req.params.id),
        req.method === "PATCH",
      ),
    );
  }
}
