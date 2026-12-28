import { z } from "zod";
import { PAGINATION_DEFAULTS } from "../../constants/index.js";
import type { PaginationMeta } from "../../types/index.js";

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(PAGINATION_DEFAULTS.PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(PAGINATION_DEFAULTS.MAX_LIMIT)
    .default(PAGINATION_DEFAULTS.LIMIT),
  sort: z.string().trim().max(64).optional(),
  q: z
    .string()
    .trim()
    .max(PAGINATION_DEFAULTS.MAX_QUERY_LENGTH)
    .optional()
    .default(""),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export function toOffsetLimit(query: Pick<PaginationQuery, "page" | "limit">) {
  const page = Math.max(1, query.page);
  const limit = Math.min(
    PAGINATION_DEFAULTS.MAX_LIMIT,
    Math.max(1, query.limit),
  );
  return {
    page,
    limit,
    offset: (page - 1) * limit,
  };
}

export function buildPagination(
  page: number,
  limit: number,
  total: number,
): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return {
    page,
    limit,
    total,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

export function parseSort<T extends string>(
  rawSort: string | undefined,
  allowedFields: readonly T[],
  defaultField: T,
  defaultDirection: "ASC" | "DESC" = "DESC",
): { field: T; direction: "ASC" | "DESC" } {
  if (!rawSort) {
    return { field: defaultField, direction: defaultDirection };
  }
  const descending = rawSort.startsWith("-");
  const candidate = (descending ? rawSort.slice(1) : rawSort) as T;
  if (!allowedFields.includes(candidate)) {
    return { field: defaultField, direction: defaultDirection };
  }
  return {
    field: candidate,
    direction: descending ? "DESC" : "ASC",
  };
}
