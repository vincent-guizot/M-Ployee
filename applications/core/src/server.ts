import { app } from "./app.js";
import { env } from "./common/config/env.js";
import { checkDatabase, db } from "./database/sequelize.js";

async function start() {
  await checkDatabase();
  const server = app.listen(env.PORT, env.HOST, () => {
    console.log(
      `${env.APP_NAME} API • http://${env.HOST}:${env.PORT}/api (Docs: http://${env.HOST}:${env.PORT}/api/docs)`,
    );
  });
  const stop = () => {
    server.close(async () => {
      await db.close();
    });
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}

start().catch((err) => {
  console.error(
    "Failed to connect to PostgreSQL. Check applications/core/.env and migrations.",
    err instanceof Error ? err.name : err,
  );
  process.exitCode = 1;
});
