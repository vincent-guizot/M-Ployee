import { Document } from "../../database/models/index.js";
import { toIsoUtc } from "../../helpers/index.js";
import type {
  ActivityEntry,
  ActivitySource,
} from "./activity-source.interface.js";

export class DocumentActivitySource implements ActivitySource {
  async collect(limit: number): Promise<ActivityEntry[]> {
    const rows = await Document.findAll({
      attributes: ["id", "name", "category", "verified", "created"],
      order: [
        ["created", "DESC"],
        ["id", "DESC"],
      ],
      limit,
    });
    return rows.map((row) => ({
      id: `document-${row.id}`,
      type: row.verified ? "DOCUMENT_VERIFIED" : "DOCUMENT_UPLOADED",
      entity: "EmployeeDocument",
      title: `#${row.id}`,
      description: `${row.category} document (${row.verified ? "VERIFIED" : "PENDING"})`,
      createdAt: toIsoUtc(row.created),
    }));
  }
}
