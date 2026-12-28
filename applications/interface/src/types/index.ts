export type ContractRole = "ADMIN" | "MEMBER";

export interface ErrorDetail {
  path: string;
  message: string;
}

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T | null;
  meta: {
    pagination?: PageMeta;
    cursor?: { nextCursor: string | null; hasMore: boolean };
  } | null;
  error: {
    code: string;
    details?: ErrorDetail[];
  } | null;
  requestId: string;
}

export interface AuthUserProfile {
  id: number;
  employeeId: number;
  email: string;
  name: string;
  role: ContractRole;
  roleId: number;
  roleName: string;
}

export interface AuthLoginResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUserProfile;
}

export interface AuthRefreshResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
}

export * from "./domain";
