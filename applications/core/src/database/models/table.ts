import {
  DataTypes as D,
  type Model,
  type ModelAttributes,
  type ModelStatic,
} from "sequelize";
import { db } from "../sequelize.js";

export interface ColumnTypes {
  int: number;
  str: string;
  bool: boolean;
  date: string;
  time: Date;
  json: Record<string, string>;
  bytes: Buffer;
}

export type ColumnSpec = keyof ColumnTypes | `${keyof ColumnTypes}?`;

type ColumnValue<K extends ColumnSpec> = K extends keyof ColumnTypes
  ? ColumnTypes[K]
  : K extends `${infer T extends keyof ColumnTypes}?`
    ? ColumnTypes[T] | null
    : never;

const sqlTypes = {
  int: D.INTEGER,
  str: D.TEXT,
  bool: D.BOOLEAN,
  date: D.DATEONLY,
  time: D.DATE,
  json: D.JSONB,
  bytes: D.BLOB,
};

export const placementColumns = {
  dept: "int",
  job: "int",
  location: "int",
  manager: "int?",
  kind: "str",
} as const;

export function defineTableModel<const S extends Record<string, ColumnSpec>>(
  tableName: string,
  columns: S,
) {
  type Row = { id: number } & { -readonly [K in keyof S]: ColumnValue<S[K]> };
  type Entity = Model<Row, Partial<Row>> & Row;
  const attrs: ModelAttributes = {
    id: { type: D.INTEGER, autoIncrement: true, primaryKey: true },
  };
  for (const [key, kind] of Object.entries(columns)) {
    attrs[key] = {
      type: sqlTypes[kind.replace("?", "") as keyof ColumnTypes],
      allowNull: kind.endsWith("?"),
    };
  }
  return db.define(tableName, attrs, {
    tableName,
    timestamps: false,
  }) as unknown as ModelStatic<Entity>;
}
