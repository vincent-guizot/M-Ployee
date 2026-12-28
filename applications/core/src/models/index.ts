import {
  DataTypes as D,
  type Model,
  type ModelAttributes,
  type ModelStatic,
} from "sequelize";
import { db } from "../config/database";

interface Types {
  int: number;
  str: string;
  bool: boolean;
  date: string;
  time: Date;
  json: Record<string, string>;
  bytes: Buffer;
}
type Spec = keyof Types | `${keyof Types}?`;
type Value<K extends Spec> = K extends keyof Types
  ? Types[K]
  : K extends `${infer T extends keyof Types}?`
    ? Types[T] | null
    : never;
const sql = {
  int: D.INTEGER,
  str: D.TEXT,
  bool: D.BOOLEAN,
  date: D.DATEONLY,
  time: D.DATE,
  json: D.JSONB,
  bytes: D.BLOB,
};
// Migrations own constraints. These mappings keep read and write attributes typed.
function table<const S extends Record<string, Spec>>(name: string, columns: S) {
  type Row = { id: number } & { -readonly [K in keyof S]: Value<S[K]> };
  type Entity = Model<Row, Partial<Row>> & Row;
  const attrs: ModelAttributes = {
    id: { type: D.INTEGER, autoIncrement: true, primaryKey: true },
  };
  for (const [key, kind] of Object.entries(columns))
    attrs[key] = {
      type: sql[kind.replace("?", "") as keyof Types],
      allowNull: kind.endsWith("?"),
    };
  return db.define(name, attrs, {
    tableName: name,
    timestamps: false,
  }) as ModelStatic<Entity>;
}
const placement = {
  dept: "int",
  job: "int",
  location: "int",
  manager: "int?",
  kind: "str",
} as const;
export const Region = table("regions", { name: "str" });
export const Country = table("countries", { name: "str", region: "int" });
export const Location = table("locations", { name: "str", country: "int" });
export const Department = table("departments", {
  name: "str",
  location: "int?",
});
export const Job = table("jobs", { name: "str" });
export const Employee = table("employees", {
  name: "str",
  email: "str",
  phone: "str",
  avatar: "int?",
  photo: "bytes?",
  photoType: "str?",
  bio: "str",
  joined: "date",
  active: "bool",
  ...placement,
});
export const History = table("employment_histories", {
  employee: "int",
  ...placement,
  start: "date",
  end: "date?",
});
export const User = table("users", {
  employee: "int",
  email: "str",
  enabled: "bool",
  passwordHash: "str?",
  sessionHash: "str?",
  sessionExpiry: "time?",
});
export const Role = table("roles", { name: "str" });
export const UserRole = db.define<
  Model<{ user: number; role: number }> & { user: number; role: number }
>(
  "user_roles",
  {
    user: { type: D.INTEGER, primaryKey: true },
    role: { type: D.INTEGER, allowNull: false },
  },
  { timestamps: false, tableName: "user_roles" },
);
export const Category = table("skill_categories", { name: "str" });
export const Skill = table("skills", { name: "str", category: "int" });
export const EmployeeSkill = table("employee_skills", {
  employee: "int",
  skill: "int",
  level: "int",
  verified: "int?",
});
export const Document = table("employee_documents", {
  employee: "int",
  name: "str",
  type: "str",
  bytes: "bytes",
  size: "int",
  category: "str",
  expiry: "date?",
  created: "time",
  verified: "int?",
});
export const Change = table("profile_change_requests", {
  employee: "int",
  author: "int",
  reviewer: "int?",
  before: "json",
  after: "json",
  status: "str",
  note: "str?",
  created: "time",
  reviewed: "time?",
});
export const Notification = table("notifications", {
  recipient: "int",
  message: "str",
  created: "time",
  seen: "bool",
  target: "str?",
});
export const Audit = table("audit_logs", {
  actor: "int",
  action: "str",
  employee: "int?",
  created: "time",
});
export const detailKeys = [
  "educations",
  "work_experiences",
  "certifications",
  "dependents",
  "emergency_contacts",
  "employee_addresses",
] as const;
const detail = (name: string) =>
  table(name, {
    employee: "int",
    title: "str",
    detail: "str",
    start: "date?",
    end: "date?",
    ...(name === "employee_addresses" ? { country: "int?" as const } : {}),
  });
export const details = Object.fromEntries(
  detailKeys.map((k) => [k, detail(k)]),
) as Record<(typeof detailKeys)[number], ReturnType<typeof detail>>;
function link(
  parent: ModelStatic<Model>,
  child: ModelStatic<Model>,
  foreignKey: string,
  as: string,
) {
  parent.hasMany(child, { foreignKey, as: child.tableName + "By" + as });
  child.belongsTo(parent, { foreignKey, as });
}
link(Region, Country, "region", "regionInfo");
link(Country, Location, "country", "countryInfo");
link(Country, details.employee_addresses, "country", "countryInfo");
link(Location, Department, "location", "office");
for (const m of [Employee, History]) {
  link(Department, m, "dept", "department");
  link(Location, m, "location", "office");
  link(Job, m, "job", "position");
  link(Employee, m, "manager", "reportsTo");
}
for (const m of [
  ...Object.values(details),
  History,
  Document,
  Change,
  EmployeeSkill,
  Audit,
])
  link(Employee, m, "employee", "person");
User.belongsTo(Employee, { foreignKey: "employee", as: "person" });
Employee.hasOne(User, { foreignKey: "employee", as: "account" });
User.hasOne(UserRole, { foreignKey: "user", as: "assignment" });
link(Role, UserRole, "role", "permission");
link(Category, Skill, "category", "group");
link(Skill, EmployeeSkill, "skill", "skillInfo");
link(User, Audit, "actor", "operator");
link(User, Notification, "recipient", "recipientInfo");
link(User, Change, "author", "requester");
link(User, Change, "reviewer", "approver");
for (const m of [Document, EmployeeSkill])
  link(User, m, "verified", "verifier");
