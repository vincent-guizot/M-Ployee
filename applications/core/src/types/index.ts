import type { ContractRole } from "../constants/index.js";

export interface Actor {
  id: number;
  employee: number;
  role: number;
  contractRole: ContractRole;
}

export interface AuthUser {
  id: number;
  role: ContractRole;
  roleId: number;
  employee: number;
}

export interface ErrorDetail {
  path: string;
  message: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface CursorMeta {
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ResponseMeta {
  pagination?: PaginationMeta;
  cursor?: CursorMeta;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T | null;
  meta: ResponseMeta | null;
  error: {
    code: string;
    details?: ErrorDetail[];
  } | null;
  requestId: string;
}

export interface ValidatedData {
  body?: unknown;
  query?: unknown;
  params?: unknown;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      requestId: string;
      user?: AuthUser;
      valid: ValidatedData;
    }
    interface Locals {
      actor: Actor;
      requestId: string;
    }
  }
}
