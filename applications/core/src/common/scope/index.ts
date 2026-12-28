import { EIMS_ROLE_IDS } from "../../constants/index.js";
import type { Actor } from "../../types/index.js";

export function isHrOrAdmin(actor: Pick<Actor, "role">): boolean {
  return actor.role <= EIMS_ROLE_IDS.HR_ADMIN;
}

export function isSuperAdmin(actor: Pick<Actor, "role">): boolean {
  return actor.role === EIMS_ROLE_IDS.SUPER_ADMIN;
}

export function employeeVisibilityScope(actor: Pick<Actor, "role">) {
  return isHrOrAdmin(actor) ? {} : { active: true };
}

export function ownedEmployeeScope(actor: Pick<Actor, "role" | "employee">) {
  return isHrOrAdmin(actor) ? {} : { employee: actor.employee };
}
