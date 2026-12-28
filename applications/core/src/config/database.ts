import { Sequelize, type Options } from "sequelize";
const options: (cli?: boolean) => Options = require("../../config/env");
export const db = new Sequelize(options());
