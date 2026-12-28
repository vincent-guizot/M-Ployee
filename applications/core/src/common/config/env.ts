import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createRequire } from "node:module";
import dotenv from "dotenv";
import { z } from "zod";

const require = createRequire(import.meta.url);
const currentDir = path.dirname(fileURLToPath(import.meta.url));
const coreRoot = path.resolve(currentDir, "../../..");

function loadEnvFiles() {
  const mode = process.env.NODE_ENV || "development";
  for (const name of [".env.local", `.env.${mode}`, ".env"]) {
    const candidate = path.join(coreRoot, name);
    if (fs.existsSync(candidate)) {
      dotenv.config({ path: candidate, quiet: true });
    }
  }
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production", "staging"])
    .default("development"),
  HOST: z.string().trim().min(1).default("127.0.0.1"),
  PORT: z.coerce.number().int().positive().max(65535).default(3315),
  CORS_ORIGIN: z.string().trim().min(1).default("http://localhost:5515"),
  APP_NAME: z.string().trim().min(1).default("M-Ployee"),
  APP_TYPE: z.string().trim().min(1).default("EIMS"),
  APP_VERSION: z.string().trim().min(1).default("1.0.0"),
  DATABASE_URL: z.string().trim().optional().default(""),
  DIRECT_URL: z.string().trim().optional().default(""),
  SKIP_DB_CREATE: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((v) => v === "true"),
  JWT_SECRET: z
    .string()
    .min(32, "JWT_SECRET must be at least 32 characters")
    .default("mployee-dev-fallback-jwt-secret-min-32-chars"),
  JWT_REFRESH_SECRET: z.string().optional().default(""),
  JWT_ACCESS_EXPIRES_IN: z.string().trim().min(2).default("15m"),
  JWT_REFRESH_EXPIRES_IN: z.string().trim().min(2).default("7d"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(4).max(15).default(10),
  SWAGGER_ENABLED: z
    .enum(["true", "false"])
    .optional()
    .default("true")
    .transform((v) => v !== "false"),
  LOG_LEVEL: z
    .enum(["debug", "info", "warn", "error"])
    .optional()
    .default("info"),
  AI_ENABLED: z
    .enum(["true", "false"])
    .optional()
    .default("false")
    .transform((v) => v === "true"),
  AI_PROVIDER: z.string().optional().default(""),
  AI_MODEL: z.string().optional().default(""),
  AI_TIMEOUT_MS: z.coerce.number().int().positive().default(30000),
});

export type Env = z.infer<typeof envSchema> & {
  EFFECTIVE_REFRESH_SECRET: string;
};

export function loadEnv(): Env {
  loadEnvFiles();
  // Validate PostgreSQL connection resolution at boot
  const { resolveConfig } = require("../../../config/config.cjs") as {
    resolveConfig: (cli?: boolean) => unknown;
  };
  resolveConfig(false);

  const raw = { ...process.env };
  // Backwards compatibility if APP_ORIGIN was set without CORS_ORIGIN
  if (!raw.CORS_ORIGIN && raw.APP_ORIGIN) {
    raw.CORS_ORIGIN = raw.APP_ORIGIN;
  }
  if (
    raw.NODE_ENV === "production" &&
    (!raw.JWT_SECRET ||
      raw.JWT_SECRET === "change-me-to-a-random-string-of-at-least-32-chars" ||
      raw.JWT_SECRET === "mployee-dev-fallback-jwt-secret-min-32-chars")
  ) {
    throw new Error("Set a unique JWT_SECRET (>= 32 chars) in production.");
  }

  const parsed = envSchema.parse(raw);
  const refreshSecret =
    parsed.JWT_REFRESH_SECRET && parsed.JWT_REFRESH_SECRET.length >= 32
      ? parsed.JWT_REFRESH_SECRET
      : `${parsed.JWT_SECRET}:refresh-token-key`;

  return {
    ...parsed,
    EFFECTIVE_REFRESH_SECRET: refreshSecret,
  };
}

export const env = loadEnv();
