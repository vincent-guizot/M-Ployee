import { z } from "zod";
import { detailKeys } from "../models";
export const id = z.coerce.number().int().positive().max(2147483647);
export const email = z.string().trim().toLowerCase().email().max(200);
export const password = z.string().min(12).max(128);
const text = z.string().trim().min(1).max(120);
export const contact = z.object({
  phone: z
    .string()
    .trim()
    .regex(/^[+() 0-9.-]{6,28}$/),
  bio: z.string().trim().max(600),
});
export const employee = contact.extend({
  name: text,
  email,
  dept: text,
  job: text,
  location: text,
  kind: z.enum(["Tetap", "Kontrak", "Magang", "Paruh waktu"]),
  manager: id.nullable(),
  joined: z.string().date(),
  effective: z.string().date().optional(),
});
export const detail = z
  .object({
    title: text,
    detail: z.string().trim().min(1).max(350),
    start: z.string().date().nullable(),
    end: z.string().date().nullable(),
  })
  .refine(
    (d) => !d.start || !d.end || d.end >= d.start,
    "Periksa urutan tanggal",
  );
export const detailKey = z.enum(detailKeys);
export const skill = z.object({ name: text, level: id.max(5), category: id });
export const review = z.object({
  approve: z.boolean(),
  note: z.string().trim().max(500).default(""),
});
export const access = z.object({
  role: id.max(4),
  email,
  enabled: z.boolean(),
  password: password.optional(),
});
export const upload = z.object({
  category: text,
  expiry: z.string().date().nullable(),
});
