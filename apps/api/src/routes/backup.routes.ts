import { Router, type RequestHandler } from "express";
import { createBackupController } from "../controllers/backup.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { adminWriteLimiter } from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import { backupService, type BackupService } from "../services/backup.service";
import { uuidParamSchema } from "../validators/common.validators";

export function createBackupRouter(
  service: BackupService = backupService,
  authMiddleware: RequestHandler = authenticate
) {
  const router = Router();
  const controller = createBackupController(service);

  const requireAdminRead = [
    authMiddleware,
    authorize("educator", "technical_admin"),
  ];
  const requireTechAdminWrite = [
    authMiddleware,
    authorize("technical_admin"),
    adminWriteLimiter,
  ];

  router.get("/status", ...requireAdminRead, controller.status);
  router.get("/manifests", ...requireAdminRead, controller.listManifests);

  router.post("/run", ...requireTechAdminWrite, controller.runManual);
  router.post(
    "/manifests/:id/restore",
    ...requireTechAdminWrite,
    validate({ params: uuidParamSchema }),
    controller.restoreManifest
  );

  // Render Cron Job endpoint secured with X-Backup-Cron-Secret
  router.post("/cron", controller.runCron);

  return router;
}

export const backupRouter = createBackupRouter();
