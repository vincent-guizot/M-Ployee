export const ROLES = {
  ADMIN: "ADMIN",
  MEMBER: "MEMBER",
} as const;

export type ContractRole = (typeof ROLES)[keyof typeof ROLES];

export const EIMS_ROLE_IDS = {
  SUPER_ADMIN: 1,
  HR_ADMIN: 2,
  MANAGER: 3,
  EMPLOYEE: 4,
} as const;

export const EIMS_ROLE_NAMES: Record<number, string> = {
  1: "Super Admin",
  2: "HR Admin",
  3: "Manager",
  4: "Karyawan",
};

export function toContractRole(roleId: number): ContractRole {
  return roleId <= EIMS_ROLE_IDS.HR_ADMIN ? ROLES.ADMIN : ROLES.MEMBER;
}

export const ERROR_CODES = {
  VALIDATION_ERROR: "VALIDATION_ERROR",
  BAD_REQUEST: "BAD_REQUEST",
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  CONFLICT: "CONFLICT",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  UNPROCESSABLE: "UNPROCESSABLE",
  RATE_LIMITED: "RATE_LIMITED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  // Domain-specific UPPER_SNAKE_CASE error codes
  FUTURE_JOIN_DATE: "FUTURE_JOIN_DATE",
  JOIN_DATE_LOCKED: "JOIN_DATE_LOCKED",
  HIERARCHY_CYCLE: "HIERARCHY_CYCLE",
  EFFECTIVE_DATE_INVALID: "EFFECTIVE_DATE_INVALID",
  ACTIVE_SUBORDINATES: "ACTIVE_SUBORDINATES",
  INACTIVE_MANAGER: "INACTIVE_MANAGER",
  PASSWORD_REQUIRED: "PASSWORD_REQUIRED",
  NO_PROFILE_CHANGES: "NO_PROFILE_CHANGES",
  PENDING_REQUEST_EXISTS: "PENDING_REQUEST_EXISTS",
  REQUEST_ALREADY_REVIEWED: "REQUEST_ALREADY_REVIEWED",
  PROFILE_CHANGED_CONFLICT: "PROFILE_CHANGED_CONFLICT",
  REJECTION_NOTE_REQUIRED: "REJECTION_NOTE_REQUIRED",
  INVALID_FILE_TYPE: "INVALID_FILE_TYPE",
} as const;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES] | string;

export const PAGINATION_DEFAULTS = {
  PAGE: 1,
  LIMIT: 20,
  MAX_LIMIT: 100,
  MAX_QUERY_LENGTH: 100,
} as const;

export const DETAIL_KEYS = [
  "educations",
  "work_experiences",
  "certifications",
  "dependents",
  "emergency_contacts",
  "employee_addresses",
] as const;

export type DetailKey = (typeof DETAIL_KEYS)[number];
