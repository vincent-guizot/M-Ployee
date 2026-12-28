import { defineTableModel } from "./table.js";

export const Certification = defineTableModel("certifications", {
  employee: "int",
  title: "str",
  detail: "str",
  start: "date?",
  end: "date?",
});
