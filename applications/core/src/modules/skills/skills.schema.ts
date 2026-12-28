import { z } from "zod";
import {
  employeeIdParamSchema,
  employeeRecordParamSchema,
  idSchema,
  shortTextSchema,
} from "../employees/employees.schema.js";

export const skillBodySchema = z.object({
  name: shortTextSchema,
  level: idSchema.max(5),
  category: idSchema,
});

export type SkillBody = z.infer<typeof skillBodySchema>;
export { employeeIdParamSchema, employeeRecordParamSchema };
