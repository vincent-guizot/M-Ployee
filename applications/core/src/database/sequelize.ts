import { createRequire } from "node:module";
import { Sequelize, type Options } from "sequelize";

const require = createRequire(import.meta.url);
const { resolveConfig } = require("../../config/config.cjs") as {
  resolveConfig: (cli?: boolean) => Options;
};

export const db = new Sequelize(resolveConfig(false));

export async function checkDatabase(): Promise<void> {
  await db.authenticate();
}
