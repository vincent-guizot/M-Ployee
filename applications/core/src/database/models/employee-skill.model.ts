import { defineTableModel } from "./table.js";

export const EmployeeSkill = defineTableModel("employee_skills", {
  employee: "int",
  skill: "int",
  level: "int",
  verified: "int?",
});
