import { z } from "zod";
require("../../config/env");
export const env = z
  .object({
    PORT: z.coerce.number().int().positive().max(65535).default(4000),
    HOST: z.string().default("127.0.0.1"),
    NODE_ENV: z
      .enum(["development", "test", "production"])
      .default("development"),
    APP_ORIGIN: z.string().url(),
    SESSION_HOURS: z.coerce.number().min(1).max(168).default(8),
  })
  .parse(process.env);
