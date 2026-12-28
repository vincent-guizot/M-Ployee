import { defineTableModel } from "./table.js";

export const Notification = defineTableModel("notifications", {
  recipient: "int",
  message: "str",
  created: "time",
  seen: "bool",
  target: "str?",
});
