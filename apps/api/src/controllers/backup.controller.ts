import crypto from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import type { BackupObjectStatus } from "@prisma/client";
import { env } from "../config/env";
import { AppError } from "../middleware/errorHandler";
import { backupService, type BackupService } from "../services/backup.service";

function timingSafeMatch(provided: string, expected: string): boolean {
  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(expected, "utf8");
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function createBackupController(service: BackupService = backupService) {
  return {
    async status(_req: Request, res: Response, next: NextFunction) {
      try {
        const summary = await service.getStatusSummary();
        res.status(200).json({ success: true, data: summary });
      } catch (error) {
        next(error);
      }
    },

    async listManifests(req: Request, res: Response, next: NextFunction) {
      try {
        const page = Number(req.query.page ?? 1) || 1;
        const limit = Math.min(50, Math.max(1, Number(req.query.limit ?? 20) || 20));
        const status = req.query.status as BackupObjectStatus | undefined;
        const sourceStoragePath =
          typeof req.query.q === "string" ? req.query.q.trim() : undefined;

        const data = await service.listManifests({
          page,
          limit,
          status,
          sourceStoragePath,
        });
        res.status(200).json({ success: true, data });
      } catch (error) {
        next(error);
      }
    },

    async runManual(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.auth) {
          throw new AppError(401, "AUTH_REQUIRED", "Authentication required.");
        }
        const job = await service.runBackupJob({
          triggerType: "manual",
          triggeredBy: req.auth.userId,
        });
        res.status(200).json({ success: true, data: job });
      } catch (error) {
        next(error);
      }
    },

    async runCron(req: Request, res: Response, next: NextFunction) {
      try {
        const expectedSecret = env.BACKUP_CRON_SECRET;
        if (!expectedSecret) {
          throw new AppError(
            503,
            "BACKUP_CRON_NOT_CONFIGURED",
            "Scheduled backup cron secret is not configured."
          );
        }

        const headerSecret = req.headers["x-backup-cron-secret"];
        const provided = Array.isArray(headerSecret)
          ? headerSecret[0]
          : headerSecret;

        if (!provided || !timingSafeMatch(provided, expectedSecret)) {
          throw new AppError(
            401,
            "INVALID_CRON_SECRET",
            "Invalid backup cron secret."
          );
        }

        const job = await service.runBackupJob({
          triggerType: "scheduled",
        });
        res.status(200).json({ success: true, data: job });
      } catch (error) {
        next(error);
      }
    },

    async restoreManifest(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.auth) {
          throw new AppError(401, "AUTH_REQUIRED", "Authentication required.");
        }
        const overwriteNewer = Boolean(
          (req.body as { overwriteNewer?: boolean } | undefined)?.overwriteNewer
        );
        const manifest = await service.restoreFromManifest(
          String(req.params.id),
          {
            overwriteNewer,
            actorId: req.auth.userId,
          }
        );
        res.status(200).json({ success: true, data: manifest });
      } catch (error) {
        next(error);
      }
    },
  };
}
