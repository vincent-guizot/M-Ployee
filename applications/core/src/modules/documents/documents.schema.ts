import { z } from "zod";
import {
  employeeIdParamSchema,
  employeeRecordParamSchema,
  idParamSchema,
  shortTextSchema,
} from "../employees/employees.schema.js";

export const uploadMetaSchema = z.object({
  category: shortTextSchema,
  expiry: z.string().date().nullable(),
});

export type UploadMeta = z.infer<typeof uploadMetaSchema>;
export { employeeIdParamSchema, employeeRecordParamSchema, idParamSchema };
