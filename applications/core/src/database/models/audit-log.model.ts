import { defineTableModel } from "./table.js";

export const Audit = defineTableModel("audit_logs", {
  actor: "int",
  action: "str",
  employee: "int?",
  created: "time",
});
