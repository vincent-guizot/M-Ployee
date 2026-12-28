"use strict";
const details = [
  "educations",
  "work_experiences",
  "certifications",
  "dependents",
  "emergency_contacts",
  "employee_addresses",
];
const order = [
  "regions",
  "countries",
  "locations",
  "departments",
  "jobs",
  "employees",
  ...details,
  "roles",
  "users",
  "user_roles",
  "skill_categories",
  "skills",
  "employee_skills",
  "employment_histories",
  "employee_documents",
  "profile_change_requests",
  "notifications",
  "audit_logs",
];
module.exports = {
  async up(q, S) {
    await q.sequelize.transaction(async (transaction) => {
      const id = () => ({
        type: S.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      });
      const fk = (model, allowNull = false) => ({
        type: S.INTEGER,
        allowNull,
        references: { model, key: "id" },
        onUpdate: "CASCADE",
        onDelete: "RESTRICT",
      });
      const text = (unique = false) => ({
        type: S.TEXT,
        allowNull: false,
        unique,
      });
      const flag = (defaultValue) => ({
        type: S.BOOLEAN,
        allowNull: false,
        defaultValue,
      });
      const day = () => ({ type: S.DATEONLY, allowNull: false });
      const created = () => ({
        type: S.DATE,
        allowNull: false,
        defaultValue: S.literal("CURRENT_TIMESTAMP"),
      });
      const name = () => ({ name: text(true) });
      const placement = () => ({
        dept: fk("departments"),
        job: fk("jobs"),
        location: fk("locations"),
        manager: fk("employees", true),
        kind: text(),
      });
      const entities = {
        regions: name(),
        countries: { ...name(), region: fk("regions") },
        locations: { ...name(), country: fk("countries") },
        departments: { ...name(), location: fk("locations", true) },
        jobs: name(),
        employees: {
          name: text(),
          email: text(true),
          phone: text(),
          avatar: S.INTEGER,
          photo: S.BLOB,
          photoType: S.STRING,
          bio: { ...text(), defaultValue: "" },
          joined: day(),
          active: flag(true),
          ...placement(),
        },
        ...Object.fromEntries(
          details.map((k) => [
            k,
            {
              employee: fk("employees"),
              title: text(),
              detail: text(),
              start: S.DATEONLY,
              end: S.DATEONLY,
              ...(k === "employee_addresses"
                ? { country: fk("countries", true) }
                : {}),
            },
          ]),
        ),
        roles: name(),
        users: {
          employee: { ...fk("employees"), unique: true },
          email: text(true),
          enabled: flag(true),
          passwordHash: S.TEXT,
          sessionHash: { type: S.STRING, unique: true },
          sessionExpiry: S.DATE,
        },
        user_roles: {
          user: { ...fk("users"), primaryKey: true },
          role: fk("roles"),
        },
        skill_categories: name(),
        skills: { ...name(), category: fk("skill_categories") },
        employee_skills: {
          employee: fk("employees"),
          skill: fk("skills"),
          level: { type: S.SMALLINT, allowNull: false },
          verified: fk("users", true),
        },
        employment_histories: {
          employee: fk("employees"),
          ...placement(),
          start: day(),
          end: S.DATEONLY,
        },
        employee_documents: {
          employee: fk("employees"),
          name: text(),
          type: text(),
          bytes: { type: S.BLOB, allowNull: false },
          size: { type: S.INTEGER, allowNull: false },
          category: text(),
          expiry: S.DATEONLY,
          created: created(),
          verified: fk("users", true),
        },
        profile_change_requests: {
          employee: fk("employees"),
          author: fk("users"),
          reviewer: fk("users", true),
          before: { type: S.JSONB, allowNull: false },
          after: { type: S.JSONB, allowNull: false },
          status: { ...text(), defaultValue: "pending" },
          note: S.TEXT,
          created: created(),
          reviewed: S.DATE,
        },
        notifications: {
          recipient: fk("users"),
          message: text(),
          created: created(),
          seen: flag(false),
          target: S.TEXT,
        },
        audit_logs: {
          actor: fk("users"),
          action: text(),
          employee: fk("employees", true),
          created: created(),
        },
      };
      for (const key of order)
        await q.createTable(
          key,
          { ...(key === "user_roles" ? {} : { id: id() }), ...entities[key] },
          { transaction },
        );
      for (const [table, fields, options] of [
        ["employees", ["manager"], {}],
        ["employees", ["dept"], {}],
        ["employee_skills", ["employee", "skill"], { unique: true }],
        [
          "employment_histories",
          ["employee"],
          { unique: true, where: { end: null } },
        ],
        [
          "profile_change_requests",
          ["employee"],
          { unique: true, where: { status: "pending" } },
        ],
        ["notifications", ["recipient", "created"], {}],
        ["employee_documents", ["employee"], {}],
        ...details.map((k) => [k, ["employee"], {}]),
      ])
        await q.addIndex(table, fields, { transaction, ...options });
      await q.sequelize.query(
        `
      ALTER TABLE employees ADD CHECK (id <> manager);
      ALTER TABLE employee_skills ADD CHECK (level BETWEEN 1 AND 5);
      ALTER TABLE employee_documents ADD CHECK (size BETWEEN 1 AND 5242880);
      ALTER TABLE profile_change_requests ADD CHECK (status IN ('pending','approved','rejected'));
      ALTER TABLE employment_histories ADD CHECK ("end" IS NULL OR "end">=start);
    `,
        { transaction },
      );
    });
  },
  async down(q) {
    await q.sequelize.transaction(async (transaction) => {
      for (const key of [...order].reverse())
        await q.dropTable(key, { transaction });
    });
  },
};
