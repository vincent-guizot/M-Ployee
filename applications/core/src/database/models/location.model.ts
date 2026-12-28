import { defineTableModel } from "./table.js";

export const Location = defineTableModel("locations", {
  name: "str",
  country: "int",
});
