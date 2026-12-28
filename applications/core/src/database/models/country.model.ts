import { defineTableModel } from "./table.js";

export const Country = defineTableModel("countries", {
  name: "str",
  region: "int",
});
