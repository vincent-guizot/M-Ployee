import { UniqueConstraintError, ForeignKeyConstraintError } from "sequelize";
import { MulterError } from "multer";
import { ZodError } from "zod";
import type { ErrorRequestHandler } from "express";
import { Issue, type ApiResult } from "../helpers/response";
export const errors: ErrorRequestHandler = (err, _req, res, _next) => {
  let error: Issue;
  let fields: string[] | undefined;
  if (err instanceof Issue) error = err;
  else if (err instanceof ZodError) {
    fields = err.issues.map((e) => e.path.join(".") || "data");
    error = new Issue(
      "Periksa isian " + fields.join(", ") + ".",
      422,
      "VALIDATION_ERROR",
    );
  } else if (err instanceof UniqueConstraintError)
    error = new Issue(
      "Data sudah terdaftar. Periksa email atau nama.",
      409,
      "CONFLICT",
    );
  else if (err instanceof ForeignKeyConstraintError)
    error = new Issue(
      "Data terkait tidak ditemukan.",
      422,
      "INVALID_REFERENCE",
    );
  else if (err instanceof MulterError || err?.status === 413)
    error = new Issue("Unggah satu berkas hingga 5 MB.", 413, "TOO_LARGE");
  else if (err?.status === 400) error = new Issue("Format data tidak valid.");
  else {
    console.error(res.locals.requestId, err?.name, err?.original?.code);
    error = new Issue(
      "Server tidak dapat memproses data.",
      500,
      "SERVER_ERROR",
    );
  }
  res
    .status(error.status)
    .json({
      success: false,
      message: error.message,
      error: { code: error.code, fields },
      data: null,
      requestId: res.locals.requestId,
    } satisfies ApiResult<never>);
};
