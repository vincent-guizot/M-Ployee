import { defineTableModel } from "./table.js";

export const WorkExperience = defineTableModel("work_experiences", {
  employee: "int",
  title: "str",
  detail: "str",
  start: "date?",
  end: "date?",
});
