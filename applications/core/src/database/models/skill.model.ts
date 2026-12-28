import { defineTableModel } from "./table.js";

export const Skill = defineTableModel("skills", {
  name: "str",
  category: "int",
});
