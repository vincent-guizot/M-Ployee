import { defineTableModel } from "./table.js";

export const Change = defineTableModel("profile_change_requests", {
  employee: "int",
  author: "int",
  reviewer: "int?",
  before: "json",
  after: "json",
  status: "str",
  note: "str?",
  created: "time",
  reviewed: "time?",
});
