import { defineTableModel } from "./table.js";

export const EmergencyContact = defineTableModel("emergency_contacts", {
  employee: "int",
  title: "str",
  detail: "str",
  start: "date?",
  end: "date?",
});
