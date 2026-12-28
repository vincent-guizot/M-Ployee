import { z } from "zod";
import { DETAIL_KEYS } from "../../constants/index.js";
import { idSchema, shortTextSchema } from "../employees/employees.schema.js";

export const detailCollectionParamSchema = z.object({
  employee: idSchema,
  table: z.enum(DETAIL_KEYS),
});

export const detailItemParamSchema = z.object({
  employee: idSchema,
  table: z.enum(DETAIL_KEYS),
  id: idSchema,
});

export const detailBodySchema = z
  .object({
    title: shortTextSchema,
    detail: z.string().trim().min(1).max(350),
    start: z.string().date().nullable(),
    end: z.string().date().nullable(),
  })
  .refine(
    (d) => !d.start || !d.end || d.end >= d.start,
    "End date must be on or after start date",
  );

export type DetailBody = z.infer<typeof detailBodySchema>;
