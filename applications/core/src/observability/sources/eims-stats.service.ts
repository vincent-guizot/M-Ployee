import { QueryTypes } from "sequelize";
import { db } from "../../database/sequelize.js";
import { toIsoUtc } from "../../helpers/index.js";

export class EimsStatsService {
  async collect(appInfo: { name: string; type: string }) {
    const [empCounts] = await db.query<{
      total: string;
      active: string;
      archived: string;
    }>(
      `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE active = true)::int AS active,
        COUNT(*) FILTER (WHERE active = false)::int AS archived
       FROM employees`,
      { type: QueryTypes.SELECT },
    );

    const [reqCounts] = await db.query<{
      total: string;
      pending: string;
      approved: string;
      rejected: string;
      latest: Date | null;
    }>(
      `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending,
        COUNT(*) FILTER (WHERE status = 'approved')::int AS approved,
        COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected,
        MAX(created) AS latest
       FROM profile_change_requests`,
      { type: QueryTypes.SELECT },
    );

    const [docCounts] = await db.query<{
      total: string;
      verified: string;
      pending: string;
    }>(
      `SELECT
        COUNT(*)::int AS total,
        COUNT(*) FILTER (WHERE verified IS NOT NULL)::int AS verified,
        COUNT(*) FILTER (WHERE verified IS NULL)::int AS pending
       FROM employee_documents`,
      { type: QueryTypes.SELECT },
    );

    const [auditLatest] = await db.query<{ latest: Date | null }>(
      `SELECT MAX(created) AS latest FROM audit_logs`,
      { type: QueryTypes.SELECT },
    );

    return {
      application: { name: appInfo.name, type: appInfo.type },
      employees: {
        total: Number(empCounts?.total ?? 0),
        active: Number(empCounts?.active ?? 0),
        archived: Number(empCounts?.archived ?? 0),
      },
      requests: {
        total: Number(reqCounts?.total ?? 0),
        pending: Number(reqCounts?.pending ?? 0),
        approved: Number(reqCounts?.approved ?? 0),
        rejected: Number(reqCounts?.rejected ?? 0),
      },
      documents: {
        total: Number(docCounts?.total ?? 0),
        verified: Number(docCounts?.verified ?? 0),
        pending: Number(docCounts?.pending ?? 0),
      },
      latest: {
        activity: auditLatest?.latest ? toIsoUtc(auditLatest.latest) : null,
        request: reqCounts?.latest ? toIsoUtc(reqCounts.latest) : null,
      },
    };
  }
}

export const eimsStatsService = new EimsStatsService();
