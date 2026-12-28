import { Audit } from "../../database/models/index.js";
import { toIsoUtc } from "../../helpers/index.js";
import type {
  ActivityEntry,
  ActivitySource,
} from "./activity-source.interface.js";

export class AuditActivitySource implements ActivitySource {
  async collect(limit: number): Promise<ActivityEntry[]> {
    const rows = await Audit.findAll({
      order: [
        ["created", "DESC"],
        ["id", "DESC"],
      ],
      limit,
    });
    return rows.map((row) => ({
      id: `audit-${row.id}`,
      type: "AUDIT_LOGGED",
      entity: "AuditLog",
      title: `#${row.id}`,
      description: row.action,
      createdAt: toIsoUtc(row.created),
    }));
  }
}
