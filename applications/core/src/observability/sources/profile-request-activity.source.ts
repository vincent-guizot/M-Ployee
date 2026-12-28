import { Change } from "../../database/models/index.js";
import { toIsoUtc } from "../../helpers/index.js";
import type {
  ActivityEntry,
  ActivitySource,
} from "./activity-source.interface.js";

export class ProfileRequestActivitySource implements ActivitySource {
  async collect(limit: number): Promise<ActivityEntry[]> {
    const rows = await Change.findAll({
      order: [
        ["created", "DESC"],
        ["id", "DESC"],
      ],
      limit,
    });
    return rows.map((row) => ({
      id: `request-${row.id}`,
      type: `REQUEST_${row.status.toUpperCase()}`,
      entity: "ProfileChangeRequest",
      title: `#${row.id}`,
      description: `Profile change request ${row.status.toUpperCase()}`,
      createdAt: toIsoUtc(row.reviewed ?? row.created),
    }));
  }
}
