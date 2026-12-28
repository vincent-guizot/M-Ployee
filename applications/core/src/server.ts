import { app } from "./app";
import { db } from "./config/database";
import { env } from "./config/env";
async function start() {
  await db.authenticate();
  const server = app.listen(env.PORT, env.HOST, () =>
    console.log("M-Ployee API • http://" + env.HOST + ":" + env.PORT),
  );
  const stop = () =>
    server.close(async () => {
      await db.close();
    });
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}
start().catch((e) => {
  console.error(
    "Gagal menghubungkan PostgreSQL. Periksa applications/core/.env dan migrasi.",
    e.name,
  );
  process.exitCode = 1;
});
