import cors from "cors";
import express from "express";
import helmet from "helmet";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import swaggerUi from "swagger-ui-express";
import { env } from "./common/config/env.js";
import { allowRoles, optionalAuthenticate } from "./common/middlewares/auth.js";
import {
  errorHandler,
  notFoundHandler,
} from "./common/middlewares/error-handler.js";
import { requestIdMiddleware } from "./common/middlewares/request-id.js";
import { ROLES } from "./constants/index.js";
import { checkDatabase } from "./database/sequelize.js";
import { buildOpenApiDocument } from "./docs/openapi.js";
import { auditLogsRouter } from "./modules/audit-logs/audit-logs.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { documentsRouter } from "./modules/documents/documents.routes.js";
import { employeesRouter } from "./modules/employees/employees.routes.js";
import { notificationsRouter } from "./modules/notifications/notifications.routes.js";
import { profileRequestsRouter } from "./modules/profile-requests/profile-requests.routes.js";
import { skillsRouter } from "./modules/skills/skills.routes.js";
import { workspaceRouter } from "./modules/workspace/workspace.routes.js";
import { createObservabilityRouter } from "./observability/observability.router.js";
import {
  auditActivitySource,
  changeRequestActivitySource,
  documentActivitySource,
  eimsStatsService,
} from "./observability/sources/index.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));

function resolveAllowedOrigins(): string[] {
  const configured = env.CORS_ORIGIN.split(",")
    .map((o) => o.trim())
    .filter(Boolean);
  if (env.NODE_ENV !== "production") {
    for (const localOrigin of [
      "http://localhost:5515",
      "http://127.0.0.1:5515",
      `http://localhost:${env.PORT}`,
      `http://127.0.0.1:${env.PORT}`,
    ]) {
      if (!configured.includes(localOrigin)) {
        configured.push(localOrigin);
      }
    }
  }
  return configured;
}

export function createApp() {
  const instance = express();
  const allowedOrigins = resolveAllowedOrigins();

  // 1. Request ID registered first (FR-003)
  instance.use(requestIdMiddleware);

  // 2. Security headers & CORS
  instance.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          "default-src": ["'self'"],
          "img-src": ["'self'", "data:", "blob:"],
          "style-src": ["'self'", "'unsafe-inline'"],
          "script-src": ["'self'", "'unsafe-inline'"],
          "upgrade-insecure-requests":
            env.NODE_ENV === "production" ? [] : null,
        },
      },
      strictTransportSecurity: env.NODE_ENV === "production",
    }),
  );

  instance.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(null, false);
      },
      credentials: true,
      exposedHeaders: ["X-Request-Id"],
    }),
  );

  instance.use("/api", express.json({ limit: "64kb" }));

  // 3. Swagger UI at /api/docs (FR-020)
  if (env.SWAGGER_ENABLED) {
    const openApiDoc = buildOpenApiDocument();
    instance.get("/api/docs.json", (_req, res) => {
      res.json(openApiDoc);
    });
    instance.use(
      "/api/docs",
      swaggerUi.serve,
      swaggerUi.setup(openApiDoc, {
        customSiteTitle: `${env.APP_NAME} API Docs`,
      }),
    );
  }

  // 4. Standard observability module under /api (FR-005, FR-006, FR-007)
  instance.use(
    "/api",
    optionalAuthenticate,
    createObservabilityRouter({
      name: env.APP_NAME,
      type: env.APP_TYPE,
      version: env.APP_VERSION,
      environment: env.NODE_ENV,
      docsUrl: "/api/docs",
      checkDatabase,
      activitySources: [
        auditActivitySource,
        changeRequestActivitySource,
        documentActivitySource,
      ],
      getStats: (appInfo) => eimsStatsService.collect(appInfo),
      access: allowRoles([ROLES.ADMIN], (req) => req.user?.role),
    }),
  );

  // 5. Per-table domain modules under /api (FR-004)
  instance.use("/api/auth", authRouter);
  instance.use("/api/workspace", workspaceRouter);
  instance.use("/api/notifications", notificationsRouter);
  instance.use("/api/audit-logs", auditLogsRouter);
  instance.use("/api/profile-requests", profileRequestsRouter);
  instance.use("/api/skills", skillsRouter);
  instance.use("/api/employees", employeesRouter);
  instance.use("/api/documents", documentsRouter);

  // Unknown API routes -> 404 NOT_FOUND
  instance.use("/api", notFoundHandler);

  // Optional static interface bundle serving in production
  const staticRoot = path.resolve(currentDir, "../../interface/dist");
  if (existsSync(path.join(staticRoot, "index.html"))) {
    instance.use(express.static(staticRoot));
    instance.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(staticRoot, "index.html"));
    });
  } else {
    instance.use(notFoundHandler);
  }

  // 6. Centralized error handler registered last (FR-001, FR-018)
  instance.use(errorHandler);

  return instance;
}

export const app = createApp();
