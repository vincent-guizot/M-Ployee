import { Router, type RequestHandler } from "express";
import { QueryTypes } from "sequelize";
import { z } from "zod";
import {
  AppError,
  sendPaginated,
  sendSuccess,
} from "../common/contract/response.js";
import { asyncHandler, validate } from "../common/middlewares/validate.js";
import {
  buildPagination,
  paginationQuerySchema,
  parseSort,
  toOffsetLimit,
  type PaginationQuery,
} from "../common/pagination/pagination.js";
import { ERROR_CODES } from "../constants/index.js";
import { db } from "../database/sequelize.js";
import { maskName } from "../helpers/index.js";
import type { ActivitySource } from "./sources/index.js";

export interface ObservabilityOptions {
  name: string;
  type: string;
  version: string;
  commit?: string;
  environment: string;
  docsUrl?: string;
  checkDatabase: () => Promise<void>;
  activitySources: ActivitySource[];
  getStats?: (appInfo: { name: string; type: string }) => Promise<unknown>;
  access: RequestHandler;
}

const publicIdParamSchema = z.object({
  id: z.coerce.number().int().positive(),
});

const PUBLIC_SORT_COLUMNS = {
  id: "e.id",
  joined: "e.joined",
  department: "d.name",
  location: "l.name",
} as const;

export function createObservabilityRouter(options: ObservabilityOptions): Router {
  if (!options.access) {
    throw new Error("createObservabilityRouter requires an explicit access policy.");
  }

  const router = Router();
  const appName = options.name || "app";
  const appType = options.type || "APP";
  const appVersion = options.version || "1.0.0";
  const commit = options.commit || process.env.GIT_COMMIT || "local";
  const docsUrl = options.docsUrl || "/api/docs";

  // Open: GET /api/health (HTTP 200 even when database is DOWN)
  router.get(
    "/health",
    asyncHandler(async (_req, res) => {
      let dbConnected = true;
      try {
        await options.checkDatabase();
      } catch {
        dbConnected = false;
      }
      sendSuccess(res, {
        status: dbConnected ? "UP" : "DOWN",
        application: appName,
        database: dbConnected ? "CONNECTED" : "DISCONNECTED",
        version: appVersion,
        timestamp: new Date().toISOString(),
        uptime: Math.floor(process.uptime()),
      });
    }),
  );

  // Open: GET /api/version
  router.get("/version", (_req, res) => {
    sendSuccess(res, {
      name: appName,
      type: appType,
      version: appVersion,
      commit,
    });
  });

  // Open: GET /api/public
  router.get("/public", (_req, res) => {
    sendSuccess(res, {
      name: appName,
      environment: options.environment,
      docsUrl,
      serverTime: new Date().toISOString(),
    });
  });

  // Open allow-list DTO (FR-007: no email, no phone, masked names)
  router.get(
    "/public/employees",
    validate(paginationQuerySchema, "query"),
    asyncHandler(async (req, res) => {
      const query = req.valid.query as PaginationQuery;
      const { page, limit, offset } = toOffsetLimit(query);
      const { field, direction } = parseSort(
        query.sort,
        ["id", "joined", "department", "location"] as const,
        "id",
        "ASC",
      );
      const sortSql = `${PUBLIC_SORT_COLUMNS[field]} ${direction}`;
      const search = query.q ? `%${query.q.toLowerCase()}%` : null;
      const whereClause = search
        ? `WHERE e.active = true AND (LOWER(d.name) LIKE $1 OR LOWER(j.name) LIKE $1 OR LOWER(l.name) LIKE $1)`
        : `WHERE e.active = true`;

      const [countRow] = await db.query<{ count: string }>(
        `SELECT COUNT(*)::int AS count
         FROM employees e
         JOIN departments d ON d.id = e.dept
         JOIN jobs j ON j.id = e.job
         JOIN locations l ON l.id = e.location
         ${whereClause}`,
        {
          bind: search ? [search] : [],
          type: QueryTypes.SELECT,
        },
      );

      const rows = await db.query<{
        id: number;
        name: string;
        department: string;
        jobTitle: string;
        location: string;
        employmentType: string;
        joinedDate: string;
      }>(
        `SELECT
           e.id,
           e.name,
           d.name AS department,
           j.name AS "jobTitle",
           l.name AS location,
           e.kind AS "employmentType",
           e.joined AS "joinedDate"
         FROM employees e
         JOIN departments d ON d.id = e.dept
         JOIN jobs j ON j.id = e.job
         JOIN locations l ON l.id = e.location
         ${whereClause}
         ORDER BY ${sortSql}, e.id ASC
         LIMIT ${limit} OFFSET ${offset}`,
        {
          bind: search ? [search] : [],
          type: QueryTypes.SELECT,
        },
      );

      const safeItems = rows.map((row) => ({
        id: row.id,
        name: maskName(row.name),
        department: row.department,
        jobTitle: row.jobTitle,
        location: row.location,
        employmentType: row.employmentType,
        joinedDate: row.joinedDate,
      }));

      sendPaginated(
        res,
        safeItems,
        buildPagination(page, limit, Number(countRow?.count ?? 0)),
      );
    }),
  );

  router.get(
    "/public/employees/:id",
    validate(publicIdParamSchema, "params"),
    asyncHandler(async (req, res) => {
      const { id } = req.valid.params as z.infer<typeof publicIdParamSchema>;
      const [row] = await db.query<{
        id: number;
        name: string;
        department: string;
        jobTitle: string;
        location: string;
        employmentType: string;
        joinedDate: string;
      }>(
        `SELECT
           e.id,
           e.name,
           d.name AS department,
           j.name AS "jobTitle",
           l.name AS location,
           e.kind AS "employmentType",
           e.joined AS "joinedDate"
         FROM employees e
         JOIN departments d ON d.id = e.dept
         JOIN jobs j ON j.id = e.job
         JOIN locations l ON l.id = e.location
         WHERE e.id = $1 AND e.active = true`,
        {
          bind: [id],
          type: QueryTypes.SELECT,
        },
      );

      if (!row) {
        throw new AppError("Employee not found.", 404, ERROR_CODES.NOT_FOUND);
      }

      sendSuccess(res, {
        id: row.id,
        name: maskName(row.name),
        department: row.department,
        jobTitle: row.jobTitle,
        location: row.location,
        employmentType: row.employmentType,
        joinedDate: row.joinedDate,
      });
    }),
  );

  // ADMIN only: GET /api/monitoring
  router.get(
    "/monitoring",
    options.access,
    asyncHandler(async (_req, res) => {
      const started = performance.now();
      let dbStatus: "CONNECTED" | "DISCONNECTED" = "CONNECTED";
      try {
        await options.checkDatabase();
      } catch {
        dbStatus = "DISCONNECTED";
      }
      const latency = Math.round((performance.now() - started) * 100) / 100;
      const mem = process.memoryUsage();
      sendSuccess(res, {
        application: appName,
        node: {
          version: process.version,
          uptime: Math.floor(process.uptime()),
          platform: process.platform,
          environment: options.environment,
        },
        memory: {
          rss: mem.rss,
          heapTotal: mem.heapTotal,
          heapUsed: mem.heapUsed,
          external: mem.external,
        },
        database: {
          status: dbStatus,
          latency,
        },
        response: {
          generatedAt: new Date().toISOString(),
        },
      });
    }),
  );

  // ADMIN only: GET /api/activities (max 30 entries, newest first, 5 per source)
  router.get(
    "/activities",
    options.access,
    asyncHandler(async (_req, res) => {
      const collected = await Promise.all(
        options.activitySources.map((source) => source.collect(5)),
      );
      const merged = collected
        .flat()
        .map((entry) => ({
          ...entry,
          application: appName,
        }))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, 30);
      sendSuccess(res, merged);
    }),
  );

  if (options.getStats) {
    const getStatsFn = options.getStats;
    router.get(
      "/stats",
      options.access,
      asyncHandler(async (_req, res) => {
        const stats = await getStatsFn({ name: appName, type: appType });
        sendSuccess(res, stats);
      }),
    );
  }

  return router;
}
