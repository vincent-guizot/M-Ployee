import { defineTableModel, placementColumns } from "./table.js";

export const History = defineTableModel("employment_histories", {
  employee: "int",
  ...placementColumns,
  start: "date",
  end: "date?",
});
