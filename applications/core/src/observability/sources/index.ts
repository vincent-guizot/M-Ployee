import { AuditActivitySource } from "./audit-activity.source.js";
import { DocumentActivitySource } from "./document-activity.source.js";
import { EimsStatsService, eimsStatsService } from "./eims-stats.service.js";
import { ProfileRequestActivitySource } from "./profile-request-activity.source.js";

export type {
  ActivityEntry,
  ActivitySource,
} from "./activity-source.interface.js";
export {
  AuditActivitySource,
  DocumentActivitySource,
  EimsStatsService,
  ProfileRequestActivitySource,
  eimsStatsService,
};

export const auditActivitySource = new AuditActivitySource();
export const changeRequestActivitySource = new ProfileRequestActivitySource();
export const documentActivitySource = new DocumentActivitySource();
