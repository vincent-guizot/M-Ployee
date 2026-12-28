import { defineTableModel } from "./table.js";

export const Department = defineTableModel("departments", {
  name: "str",
  location: "int?",
});
