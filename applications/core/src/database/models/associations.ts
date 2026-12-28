import type { Model, ModelStatic } from "sequelize";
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

let registered = false;

function link(
  parent: ModelStatic<Model>,
  child: ModelStatic<Model>,
  foreignKey: string,
  as: string,
) {
  parent.hasMany(child, { foreignKey, as: child.tableName + "By" + as });
  child.belongsTo(parent, { foreignKey, as });
}

export function registerAssociations() {
  if (registered) return;
  registered = true;

  link(Region, Country, "region", "regionInfo");
  link(Country, Location, "country", "countryInfo");
  link(Country, EmployeeAddress, "country", "countryInfo");
  link(Location, Department, "location", "office");

  for (const model of [Employee, History]) {
    link(Department, model, "dept", "department");
    link(Location, model, "location", "office");
    link(Job, model, "job", "position");
    link(Employee, model, "manager", "reportsTo");
  }

  for (const model of [
    Education,
    WorkExperience,
    Certification,
    Dependent,
    EmergencyContact,
    EmployeeAddress,
    History,
    Document,
    Change,
    EmployeeSkill,
    Audit,
  ]) {
    link(Employee, model, "employee", "person");
  }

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
  for (const model of [Document, EmployeeSkill]) {
    link(User, model, "verified", "verifier");
  }
}
