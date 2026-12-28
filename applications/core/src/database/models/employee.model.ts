import { defineTableModel, placementColumns } from "./table.js";

export const Employee = defineTableModel("employees", {
  name: "str",
  email: "str",
  phone: "str",
  avatar: "int?",
  photo: "bytes?",
  photoType: "str?",
  bio: "str",
  joined: "date",
  active: "bool",
  ...placementColumns,
});
