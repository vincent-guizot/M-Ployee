import { Router, type RequestHandler } from "express";
import multer from "multer";
import { check } from "../../common/contract/response.js";
import { authenticate } from "../../common/middlewares/auth.js";
import { asyncHandler, validate } from "../../common/middlewares/validate.js";
import { paginationQuerySchema } from "../../common/pagination/pagination.js";
import { isHrOrAdmin } from "../../common/scope/index.js";
import { documentController } from "./documents.controller.js";
import {
  employeeIdParamSchema,
  employeeRecordParamSchema,
  idParamSchema,
} from "./documents.schema.js";

const singleUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 8,
    fieldSize: 4096,
  },
}).single("file");

const requireHrOrAdminGuard: RequestHandler = (_req, res, next) => {
  try {
    check(isHrOrAdmin(res.locals.actor));
    next();
  } catch (err) {
    next(err);
  }
};

export const documentsRouter = Router();
documentsRouter.use(authenticate);
documentsRouter.get(
  "/",
  validate(paginationQuerySchema, "query"),
  asyncHandler(documentController.list),
);
documentsRouter.get(
  "/:id",
  validate(idParamSchema, "params"),
  asyncHandler(documentController.downloadDocument),
);

export const employeeDocumentsRouter = Router({ mergeParams: true });
employeeDocumentsRouter.get(
  "/:id/photo",
  validate(idParamSchema, "params"),
  asyncHandler(documentController.downloadPhoto),
);
employeeDocumentsRouter.post(
  "/:employee/photo",
  validate(employeeIdParamSchema, "params"),
  singleUpload,
  asyncHandler(documentController.uploadPhoto),
);
employeeDocumentsRouter.post(
  "/:employee/documents",
  validate(employeeIdParamSchema, "params"),
  singleUpload,
  asyncHandler(documentController.uploadDocument),
);
employeeDocumentsRouter.patch(
  "/:employee/documents/:id/verify",
  requireHrOrAdminGuard,
  validate(employeeRecordParamSchema, "params"),
  asyncHandler(documentController.verifyDocument),
);
employeeDocumentsRouter.delete(
  "/:employee/documents/:id",
  validate(employeeRecordParamSchema, "params"),
  asyncHandler(documentController.deleteDocument),
);
