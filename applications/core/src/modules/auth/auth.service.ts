import { createHash, randomUUID } from "node:crypto";
import { createRequire } from "node:module";
import jwt, { type SignOptions } from "jsonwebtoken";
import { Op } from "sequelize";
import { env } from "../../common/config/env.js";
import { AppError, check } from "../../common/contract/response.js";
import {
  EIMS_ROLE_NAMES,
  ERROR_CODES,
  toContractRole,
  type ContractRole,
} from "../../constants/index.js";
import { Employee, User, UserRole } from "../../database/models/index.js";
import type { LoginBody, RefreshBody } from "./auth.schema.js";

const require = createRequire(import.meta.url);
export const passwords = require("../../../config/password.cjs") as {
  hash: (password: string) => Promise<string>;
  verify: (password: string, stored: string | null) => Promise<boolean>;
};

export class AuthService {
  private digestToken(value: string): string {
    return createHash("sha256").update(value).digest("hex");
  }

  private parseDurationSeconds(spec: string, fallbackSeconds: number): number {
    const match = /^(\d+)\s*([smhd])$/i.exec(spec.trim());
    if (!match) return fallbackSeconds;
    const amount = Number(match[1]);
    const unit = match[2].toLowerCase();
    const factor =
      unit === "s" ? 1 : unit === "m" ? 60 : unit === "h" ? 3600 : 86400;
    return amount * factor;
  }

  private issueTokens(userId: number, role: ContractRole) {
    const expiresIn = this.parseDurationSeconds(env.JWT_ACCESS_EXPIRES_IN, 900);
    const refreshSeconds = this.parseDurationSeconds(
      env.JWT_REFRESH_EXPIRES_IN,
      7 * 86400,
    );
    const accessToken = jwt.sign({ sub: userId, role }, env.JWT_SECRET, {
      algorithm: "HS256",
      expiresIn: env.JWT_ACCESS_EXPIRES_IN as SignOptions["expiresIn"],
    });

    const refreshToken = jwt.sign(
      { sub: userId, jti: randomUUID() },
      env.EFFECTIVE_REFRESH_SECRET,
      {
        algorithm: "HS256",
        expiresIn: env.JWT_REFRESH_EXPIRES_IN as SignOptions["expiresIn"],
      },
    );

    return {
      accessToken,
      refreshToken,
      expiresIn,
      refreshExpiry: new Date(Date.now() + refreshSeconds * 1000),
    };
  }

  async login(input: LoginBody) {
    const user = await User.findOne({
      where: { email: input.email, enabled: true },
    });
    const valid = await passwords.verify(
      input.password,
      user?.passwordHash ?? null,
    );
    check(
      valid && user,
      "Invalid email or password.",
      401,
      ERROR_CODES.UNAUTHORIZED,
    );

    const employee = await Employee.findOne({
      where: { id: user.employee, active: true },
      attributes: ["id", "name", "email"],
    });
    check(
      employee,
      "Employee profile is archived or inactive.",
      401,
      ERROR_CODES.UNAUTHORIZED,
    );

    const assignment = await UserRole.findByPk(user.id);
    check(assignment, "Account role is missing.", 403, ERROR_CODES.FORBIDDEN);

    const contractRole = toContractRole(assignment.role);
    const { accessToken, refreshToken, expiresIn, refreshExpiry } =
      this.issueTokens(user.id, contractRole);

    const [updated] = await User.update(
      {
        sessionHash: this.digestToken(refreshToken),
        sessionExpiry: refreshExpiry,
      },
      {
        where: {
          id: user.id,
          enabled: true,
          passwordHash: user.passwordHash,
        },
      },
    );
    check(
      updated === 1,
      "Account credentials changed; please sign in again.",
      401,
      ERROR_CODES.UNAUTHORIZED,
    );

    return {
      accessToken,
      refreshToken,
      expiresIn,
      user: {
        id: user.id,
        employeeId: employee.id,
        email: user.email,
        name: employee.name,
        role: contractRole,
        roleId: assignment.role,
        roleName: EIMS_ROLE_NAMES[assignment.role] ?? "Karyawan",
      },
    };
  }

  async refresh(input: RefreshBody) {
    let decoded: { sub?: number | string; jti?: string };
    try {
      decoded = jwt.verify(input.refreshToken, env.EFFECTIVE_REFRESH_SECRET, {
        algorithms: ["HS256"],
      }) as { sub?: number | string; jti?: string };
    } catch {
      throw new AppError(
        "Invalid or expired refresh token.",
        401,
        ERROR_CODES.UNAUTHORIZED,
      );
    }

    const userId = Number(decoded.sub);
    if (!Number.isInteger(userId) || userId <= 0 || !decoded.jti) {
      throw new AppError(
        "Invalid refresh token payload.",
        401,
        ERROR_CODES.UNAUTHORIZED,
      );
    }

    const currentHash = this.digestToken(input.refreshToken);
    const user = await User.findOne({
      where: {
        id: userId,
        enabled: true,
        sessionHash: currentHash,
        sessionExpiry: { [Op.gt]: new Date() },
      },
      include: [
        {
          model: Employee,
          as: "person",
          attributes: ["id"],
          required: true,
          where: { active: true },
        },
      ],
    });

    if (!user) {
      throw new AppError(
        "Refresh token has been revoked or expired.",
        401,
        ERROR_CODES.UNAUTHORIZED,
      );
    }

    const assignment = await UserRole.findByPk(user.id);
    check(assignment, "Account role is missing.", 403, ERROR_CODES.FORBIDDEN);

    const contractRole = toContractRole(assignment.role);
    const { accessToken, refreshToken, expiresIn, refreshExpiry } =
      this.issueTokens(user.id, contractRole);

    const [rotated] = await User.update(
      {
        sessionHash: this.digestToken(refreshToken),
        sessionExpiry: refreshExpiry,
      },
      {
        where: {
          id: user.id,
          enabled: true,
          sessionHash: currentHash,
        },
      },
    );
    check(
      rotated === 1,
      "Refresh token was already used.",
      401,
      ERROR_CODES.UNAUTHORIZED,
    );

    return { accessToken, refreshToken, expiresIn };
  }

  async getCurrentUser(userId: number) {
    const user = await User.findOne({
      where: { id: userId, enabled: true },
      attributes: ["id", "email", "employee"],
    });
    check(user, "User account not found.", 401, ERROR_CODES.UNAUTHORIZED);

    const employee = await Employee.findOne({
      where: { id: user.employee, active: true },
      attributes: ["id", "name"],
    });
    check(
      employee,
      "Employee profile not found.",
      401,
      ERROR_CODES.UNAUTHORIZED,
    );

    const assignment = await UserRole.findByPk(user.id);
    check(assignment, "Account role is missing.", 403, ERROR_CODES.FORBIDDEN);

    const contractRole = toContractRole(assignment.role);
    return {
      id: user.id,
      employeeId: employee.id,
      email: user.email,
      name: employee.name,
      role: contractRole,
      roleId: assignment.role,
      roleName: EIMS_ROLE_NAMES[assignment.role] ?? "Karyawan",
    };
  }

  async logout(options: { userId?: number; refreshToken?: string }) {
    if (options.userId) {
      await User.update(
        { sessionHash: null, sessionExpiry: null },
        { where: { id: options.userId } },
      );
      return;
    }
    if (options.refreshToken) {
      await User.update(
        { sessionHash: null, sessionExpiry: null },
        { where: { sessionHash: this.digestToken(options.refreshToken) } },
      );
    }
  }
}

export const authService = new AuthService();
