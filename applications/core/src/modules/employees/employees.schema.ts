import { z } from "zod";

export const idSchema = z.coerce.number().int().positive().max(2147483647);
export const emailSchema = z.string().trim().toLowerCase().email().max(200);
export const passwordSchema = z.string().min(3).max(128);
export const shortTextSchema = z.string().trim().min(1).max(120);

export const employeeIdParamSchema = z.object({
  employee: idSchema,
});

export const idParamSchema = z.object({
  id: idSchema,
});

export const employeeRecordParamSchema = z.object({
  employee: idSchema,
  id: idSchema,
});

export const contactBodySchema = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^[+() 0-9.-]{6,28}$/, "Invalid phone number format"),
  bio: z.string().trim().max(600),
});

export const employeeBodySchema = contactBodySchema.extend({
  name: shortTextSchema,
  email: emailSchema,
  dept: shortTextSchema,
  job: shortTextSchema,
  location: shortTextSchema,
  kind: z.enum(["Tetap", "Kontrak", "Magang", "Paruh waktu"]),
  manager: idSchema.nullable(),
  joined: z.string().date(),
  effective: z.string().date().optional(),
});

export const accessBodySchema = z.object({
  role: idSchema.max(4),
  email: emailSchema,
  enabled: z.boolean(),
  password: passwordSchema.optional(),
});

export type ContactBody = z.infer<typeof contactBodySchema>;
export type EmployeeBody = z.infer<typeof employeeBodySchema>;
export type AccessBody = z.infer<typeof accessBodySchema>;
