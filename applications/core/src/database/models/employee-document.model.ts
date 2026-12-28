import { defineTableModel } from "./table.js";

export const Document = defineTableModel("employee_documents", {
  employee: "int",
  name: "str",
  type: "str",
  bytes: "bytes",
  size: "int",
  category: "str",
  expiry: "date?",
  created: "time",
  verified: "int?",
});
