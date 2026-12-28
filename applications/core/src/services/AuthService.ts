import { createHash, randomBytes } from "node:crypto";
import { Op } from "sequelize";
import { z } from "zod";
import { User, UserRole, Employee } from "../models";
import { env } from "../config/env";
import { check } from "../helpers/response";
import { email } from "../helpers/schema";
import type { Actor } from "../types/auth";
export const passwords: {
  hash: (password: string) => Promise<string>;
  verify: (password: string, stored: string | null) => Promise<boolean>;
} = require("../../config/password");
const digest = (value: string) =>
  createHash("sha256").update(value).digest("hex");
export class AuthService {
  static async login(body: unknown) {
    const input = z
      .object({ email, password: z.string().min(1).max(128) })
      .parse(body);
    const user = await User.findOne({
      where: { email: input.email, enabled: true },
    });
    const valid = await passwords.verify(
      input.password,
      user?.passwordHash ?? null,
    );
    check(
      valid && user,
      "Email atau kata sandi salah, atau akses dinonaktifkan.",
      401,
    );
    const token = randomBytes(32).toString("hex");
    const expires = new Date(Date.now() + env.SESSION_HOURS * 3600000);
    const [updated] = await User.update(
      { sessionHash: digest(token), sessionExpiry: expires },
      {
        where: { id: user.id, enabled: true, passwordHash: user.passwordHash },
      },
    );
    check(updated === 1, "Akun berubah. Masuk kembali.", 401);
    return { token, expires };
  }
  static async identify(token: string | undefined): Promise<Actor> {
    check(token, "Silakan masuk ke M-Ployee.", 401);
    const user = await User.findOne({
      where: {
        sessionHash: digest(token),
        enabled: true,
        sessionExpiry: { [Op.gt]: new Date() },
      },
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
    check(user, "Sesi berakhir. Silakan masuk kembali.", 401);
    const assignment = await UserRole.findByPk(user.id);
    check(assignment);
    return { id: user.id, employee: user.employee, role: assignment.role };
  }
  static async logout(token: string) {
    await User.update(
      { sessionHash: null, sessionExpiry: null },
      { where: { sessionHash: digest(token) } },
    );
  }
}
