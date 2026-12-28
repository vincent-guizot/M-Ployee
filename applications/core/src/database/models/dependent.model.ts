import { defineTableModel } from "./table.js";

export const Dependent = defineTableModel("dependents", {
  employee: "int",
  title: "str",
  detail: "str",
  start: "date?",
  end: "date?",
});
