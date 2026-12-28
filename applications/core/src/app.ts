import express from "express";
import helmet from "helmet";
import path from "node:path";
import { existsSync } from "node:fs";
import { randomUUID } from "node:crypto";
import router from "./routes";
import { errors } from "./middlewares/errors";
import { Issue } from "./helpers/response";
import { env } from "./config/env";
export const app = express();
app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "upgrade-insecure-requests": env.NODE_ENV === "production" ? [] : null,
      },
    },
    strictTransportSecurity: env.NODE_ENV === "production",
  }),
);
app.use(
  "/api",
  (_req, res, next) => {
    res.locals.requestId = randomUUID();
    res.set("x-request-id", res.locals.requestId);
    res.set("Cache-Control", "private, no-store");
    next();
  },
  express.json({ limit: "64kb" }),
);
app.use("/api/v1", router);
app.use("/api", () => {
  throw new Issue("Endpoint tidak ditemukan.", 404, "NOT_FOUND");
});
const root = path.resolve(__dirname, "../../interface/dist");
if (existsSync(path.join(root, "index.html"))) {
  app.use(express.static(root));
  app.get("/{*path}", (_req, res) =>
    res.sendFile(path.join(root, "index.html")),
  );
}
app.use(errors);
