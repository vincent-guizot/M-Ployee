import { QueryTypes, Transaction } from "sequelize";
import {
  isHrOrAdmin,
  isSuperAdmin,
  ownedEmployeeScope,
} from "../../common/scope/index.js";
import {
  Category,
  Change,
  Department,
  detailKeys,
  Document,
  Job,
  Location,
  Notification,
  Role,
} from "../../database/models/index.js";
import { db } from "../../database/sequelize.js";
import type { Actor } from "../../types/index.js";

const employeeQuery = `SELECT e.id,e.name,e.email,e.phone,e.avatar,e.photo IS NOT NULL AS photo,e.bio,e.joined,e.active,e.manager,d.name dept,j.name job,l.name location,e.kind
FROM employees e JOIN departments d ON d.id=e.dept JOIN jobs j ON j.id=e.job JOIN locations l ON l.id=e.location`;

export class WorkspaceService {
  async loadSnapshot(me: Actor) {
    const hr = isHrOrAdmin(me);
    const admin = isSuperAdmin(me);
    const scope = ownedEmployeeScope(me);

    return db.transaction(
      {
        isolationLevel: Transaction.ISOLATION_LEVELS.REPEATABLE_READ,
        readOnly: true,
      },
      async (transaction) => {
        const select = (sql: string) =>
          db.query(sql, {
            type: QueryTypes.SELECT,
            transaction,
            bind: sql.includes("$1") ? [me.employee] : [],
          });
        const visible = hr ? "" : " WHERE e.active";
        const named = {
          attributes: ["name"],
          order: ["name" as const],
          raw: true,
          transaction,
        };
        const records: Record<string, object[]> = {};
        for (const [i, key] of detailKeys.entries()) {
          const condition = hr ? "" : i >= 3 ? " WHERE t.employee=$1" : visible;
          records[key] = await select(
            "SELECT t.* FROM " +
              key +
              " t JOIN employees e ON e.id=t.employee" +
              condition +
              " ORDER BY t.start DESC NULLS LAST,t.id DESC",
          );
        }
        return {
          me: {
            id: me.id,
            employee: me.employee,
            role: me.role,
            contractRole: me.contractRole,
          },
          employees: await select(employeeQuery + visible + " ORDER BY e.id"),
          jobs: await Job.findAll(named),
          departments: await Department.findAll(named),
          locations: await Location.findAll(named),
          categories: await Category.findAll({ transaction, order: ["id"] }),
          skills: await select(
            'SELECT s.*,c.name "categoryName" FROM skills s JOIN skill_categories c ON s.category=c.id ORDER BY s.name',
          ),
          employee_skills: await select(
            "SELECT es.*, s.name FROM employee_skills es JOIN skills s ON s.id=es.skill JOIN employees e ON e.id=es.employee" +
              visible +
              " ORDER BY es.level DESC,s.name",
          ),
          histories: await select(
            `SELECT h.id,h.employee,h.start,h.end,h.kind,d.name dept,j.name job,l.name location,m.name manager
    FROM employment_histories h JOIN employees e ON e.id=h.employee JOIN departments d ON d.id=h.dept JOIN jobs j ON j.id=h.job JOIN locations l ON l.id=h.location LEFT JOIN employees m ON m.id=h.manager` +
              visible +
              " ORDER BY h.start DESC,h.id DESC",
          ),
          docs: await Document.findAll({
            attributes: { exclude: ["bytes"] },
            where: scope,
            order: [["id", "DESC"]],
            transaction,
          }),
          requests: await Change.findAll({
            where: scope,
            order: [["created", "DESC"]],
            transaction,
          }),
          notifications: await Notification.findAll({
            where: { recipient: me.id },
            order: [["created", "DESC"]],
            limit: 100,
            transaction,
          }),
          ...records,
          audit: hr
            ? await select(
                'SELECT a.*,e.name "actorName" FROM audit_logs a JOIN users u ON u.id=a.actor JOIN employees e ON u.employee=e.id ORDER BY a.id DESC LIMIT 250',
              )
            : [],
          users: admin
            ? await select(
                'SELECT u.id,u.employee,u.enabled,u.email,u."passwordHash" IS NOT NULL AS "hasPassword", r.role FROM users u JOIN user_roles r ON u.id=r."user"',
              )
            : [],
          roles: admin
            ? await Role.findAll({ order: ["id"], transaction })
            : [],
        };
      },
    );
  }
}

export const workspaceService = new WorkspaceService();
