import type { Request, RequestHandler } from "express";
import jwt from "jsonwebtoken";
import {
  ERROR_CODES,
  ROLES,
  toContractRole,
  type ContractRole,
} from "../../constants/index.js";
import { Employee, User, UserRole } from "../../database/models/index.js";
import type { Actor, AuthUser } from "../../types/index.js";
import { env } from "../config/env.js";
import { AppError } from "../contract/response.js";

interface AccessTokenPayload {
  sub: number | string;
  role: ContractRole;
  iat?: number;
  exp?: number;
}

export function extractBearerToken(req: Request): string | null {
  const header = req.get("authorization");
  if (!header) return null;
  const match = /^Bearer\s+(\S+)$/i.exec(header.trim());
  if (!match) {
    throw new AppError(
      "Malformed Authorization header; expected Bearer token.",
      401,
      ERROR_CODES.UNAUTHORIZED,
    );
  }
  return match[1];
}

export async function resolveAuthUserFromToken(
  token: string,
): Promise<{ user: AuthUser; actor: Actor }> {
  let decoded: AccessTokenPayload;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET, {
      algorithms: ["HS256"],
    }) as unknown as AccessTokenPayload;
  } catch {
    throw new AppError(
      "Invalid or expired access token.",
      401,
      ERROR_CODES.UNAUTHORIZED,
    );
  }

  const userId = Number(decoded.sub);
  if (
    !Number.isInteger(userId) ||
    userId <= 0 ||
    (decoded.role !== ROLES.ADMIN && decoded.role !== ROLES.MEMBER)
  ) {
    throw new AppError(
      "Invalid token payload.",
      401,
      ERROR_CODES.UNAUTHORIZED,
    );
  }

  const account = await User.findOne({
    where: { id: userId, enabled: true },
    attributes: ["id", "employee"],
    include: [
      {
        model: Employee,
        as: "person",
        attributes: [],
        required: true,
        where: { active: true },
      },
    ],
  });

  if (!account) {
    throw new AppError(
      "Account is inactive or no longer exists.",
      401,
      ERROR_CODES.UNAUTHORIZED,
    );
  }

  const assignment = await UserRole.findByPk(account.id);
  if (!assignment) {
    throw new AppError(
      "Account has no assigned role.",
      403,
      ERROR_CODES.FORBIDDEN,
    );
  }

  const contractRole = toContractRole(assignment.role);
  const authUser: AuthUser = {
    id: account.id,
    role: contractRole,
    roleId: assignment.role,
    employee: account.employee,
  };
  const actor: Actor = {
    id: account.id,
    employee: account.employee,
    role: assignment.role,
    contractRole,
  };
  return { user: authUser, actor };
}

export const authenticate: RequestHandler = async (req, res, next) => {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      throw new AppError(
        "Authentication token is required.",
        401,
        ERROR_CODES.UNAUTHORIZED,
      );
    }
    const { user, actor } = await resolveAuthUserFromToken(token);
    req.user = user;
    res.locals.actor = actor;
    next();
  } catch (err) {
    next(err);
  }
};

export const optionalAuthenticate: RequestHandler = async (req, res, next) => {
  try {
    if (!req.get("authorization")) {
      next();
      return;
    }
    const token = extractBearerToken(req);
    if (token) {
      const { user, actor } = await resolveAuthUserFromToken(token);
      req.user = user;
      res.locals.actor = actor;
    }
    next();
  } catch (err) {
    next(err);
  }
};

export function requireRoles(
  allowedRoles: readonly ContractRole[],
): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) {
      next(
        new AppError(
          "Authentication token is required.",
          401,
          ERROR_CODES.UNAUTHORIZED,
        ),
      );
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      next(
        new AppError(
          "Insufficient role permissions.",
          403,
          ERROR_CODES.FORBIDDEN,
        ),
      );
      return;
    }
    next();
  };
}

export function allowRoles(
  allowedRoles: readonly ContractRole[],
  getRole: (req: Request) => ContractRole | undefined = (req) => req.user?.role,
): RequestHandler {
  return (req, _res, next) => {
    const role = getRole(req);
    if (!role) {
      next(
        new AppError(
          "Authentication token is required.",
          401,
          ERROR_CODES.UNAUTHORIZED,
        ),
      );
      return;
    }
    if (!allowedRoles.includes(role)) {
      next(
        new AppError(
          "Insufficient role permissions.",
          403,
          ERROR_CODES.FORBIDDEN,
        ),
      );
      return;
    }
    next();
  };
}
