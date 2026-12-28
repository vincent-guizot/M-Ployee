import { z } from "zod";
import {
  contactBodySchema,
  employeeIdParamSchema,
  employeeRecordParamSchema,
} from "../employees/employees.schema.js";

export const reviewBodySchema = z.object({
  approve: z.boolean(),
  note: z.string().trim().max(500).default(""),
});

export type ReviewBody = z.infer<typeof reviewBodySchema>;
export { contactBodySchema, employeeIdParamSchema, employeeRecordParamSchema };
