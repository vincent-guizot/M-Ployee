import { defineTableModel } from "./table.js";

export const Education = defineTableModel("educations", {
  employee: "int",
  title: "str",
  detail: "str",
  start: "date?",
  end: "date?",
});
