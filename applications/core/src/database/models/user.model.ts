import { defineTableModel } from "./table.js";

export const User = defineTableModel("users", {
  employee: "int",
  email: "str",
  enabled: "bool",
  passwordHash: "str?",
  sessionHash: "str?",
  sessionExpiry: "time?",
});
