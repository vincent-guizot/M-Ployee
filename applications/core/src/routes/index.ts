import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import multer from "multer";
import { AuthController } from "../controllers/AuthController";
import { WorkspaceController } from "../controllers/WorkspaceController";
import { EmployeeController } from "../controllers/EmployeeController";
import { ProfileController } from "../controllers/ProfileController";
import { DocumentController } from "../controllers/DocumentController";
import { protect, checkOrigin } from "../middlewares/auth";
import { Issue, ok } from "../helpers/response";
import { db } from "../config/database";
const router = Router();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 8, fieldSize: 4096 },
}).single("file");
router.use(checkOrigin);
router.get("/health", async (_req, res) => {
  await db.authenticate();
  ok(res, { status: "ok" });
});
router.post(
  "/auth/login",
  rateLimit({
    windowMs: 15 * 60_000,
    limit: 12,
    skipSuccessfulRequests: true,
    standardHeaders: true,
    legacyHeaders: false,
    handler: () => {
      throw new Issue(
        "Terlalu banyak percobaan. Coba lagi nanti.",
        429,
        "RATE_LIMIT",
      );
    },
  }),
  AuthController.login,
);
router.post("/auth/logout", AuthController.logout);
router.use(protect);
router.get("/workspace", WorkspaceController.load);
router.patch("/notifications/seen", WorkspaceController.seen);
router.get("/documents/:id", DocumentController.download);
router.get("/employees/:id/photo", DocumentController.download);
router.post("/employees", EmployeeController.save);
router.put("/employees/:employee", EmployeeController.save);
router.patch("/employees/:employee/archive", EmployeeController.archive);
router.put("/employees/:employee/access", EmployeeController.access);
router.post("/employees/:employee/requests", ProfileController.request);
router.patch("/employees/:employee/requests/:id", ProfileController.review);
router.post("/employees/:employee/details/:table", ProfileController.detail);
router.delete(
  "/employees/:employee/details/:table/:id",
  ProfileController.detail,
);
router.put("/employees/:employee/skills", ProfileController.skill);
router.patch(
  "/employees/:employee/skills/:id/verify",
  ProfileController.changeSkill,
);
router.delete("/employees/:employee/skills/:id", ProfileController.changeSkill);
router.post("/employees/:employee/photo", upload, DocumentController.upload);
router.post(
  "/employees/:employee/documents",
  upload,
  DocumentController.upload,
);
router.patch(
  "/employees/:employee/documents/:id/verify",
  DocumentController.update,
);
router.delete("/employees/:employee/documents/:id", DocumentController.update);
export default router;
