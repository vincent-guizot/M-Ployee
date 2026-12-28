import { DataTypes, type Model } from "sequelize";
import { db } from "../sequelize.js";

export const UserRole = db.define<
  Model<{ user: number; role: number }> & { user: number; role: number }
>(
  "user_roles",
  {
    user: { type: DataTypes.INTEGER, primaryKey: true },
    role: { type: DataTypes.INTEGER, allowNull: false },
  },
  { timestamps: false, tableName: "user_roles" },
);
