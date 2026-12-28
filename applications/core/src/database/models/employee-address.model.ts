import { defineTableModel } from "./table.js";

export const EmployeeAddress = defineTableModel("employee_addresses", {
  employee: "int",
  title: "str",
  detail: "str",
  start: "date?",
  end: "date?",
  country: "int?",
});
