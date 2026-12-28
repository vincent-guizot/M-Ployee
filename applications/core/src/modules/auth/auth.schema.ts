import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().email().max(200);

export const loginBodySchema = z.object({
  email: emailSchema,
  password: z.string().min(1, "Password is required").max(128),
});

export const refreshBodySchema = z.object({
  refreshToken: z.string().trim().min(10, "Refresh token is required"),
});

export const logoutBodySchema = z
  .object({
    refreshToken: z.string().trim().optional(),
  })
  .optional();

export type LoginBody = z.infer<typeof loginBodySchema>;
export type RefreshBody = z.infer<typeof refreshBodySchema>;
