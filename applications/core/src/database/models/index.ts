import { DETAIL_KEYS, type DetailKey } from "../../constants/index.js";
import { registerAssociations } from "./associations.js";
import { Audit } from "./audit-log.model.js";
import { Certification } from "./certification.model.js";
import { Country } from "./country.model.js";
import { Department } from "./department.model.js";
import { Dependent } from "./dependent.model.js";
import { Education } from "./education.model.js";
import { EmergencyContact } from "./emergency-contact.model.js";
import { EmployeeAddress } from "./employee-address.model.js";
import { Document } from "./employee-document.model.js";
import { EmployeeSkill } from "./employee-skill.model.js";
import { Employee } from "./employee.model.js";
import { History } from "./employment-history.model.js";
import { Job } from "./job.model.js";
import { Location } from "./location.model.js";
import { Notification } from "./notification.model.js";
import { Change } from "./profile-change-request.model.js";
import { Region } from "./region.model.js";
import { Role } from "./role.model.js";
import { Category } from "./skill-category.model.js";
import { Skill } from "./skill.model.js";
import { UserRole } from "./user-role.model.js";
import { User } from "./user.model.js";
import { WorkExperience } from "./work-experience.model.js";

registerAssociations();

export const detailKeys = DETAIL_KEYS;

export const details: Record<
  DetailKey,
  | typeof Education
  | typeof WorkExperience
  | typeof Certification
  | typeof Dependent
  | typeof EmergencyContact
  | typeof EmployeeAddress
> = {
  educations: Education,
  work_experiences: WorkExperience,
  certifications: Certification,
  dependents: Dependent,
  emergency_contacts: EmergencyContact,
  employee_addresses: EmployeeAddress,
};

export {
  Audit,
  Category,
  Certification,
  Change,
  Country,
  Department,
  Dependent,
  Document,
  Education,
  EmergencyContact,
  Employee,
  EmployeeAddress,
  EmployeeSkill,
  History,
  Job,
  Location,
  Notification,
  Region,
  Role,
  Skill,
  User,
  UserRole,
  WorkExperience,
};
