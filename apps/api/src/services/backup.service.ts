import { createHash } from "node:crypto";
import type { BackupJobStatus, BackupObjectStatus } from "@prisma/client";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import {
  captureBackendException,
  scrubSensitiveString,
} from "../config/sentry";
import { AppError } from "../middleware/errorHandler";
import {
  backupStorageService,
  type BackupStorageAdapter,
} from "./backupStorage.service";
import {
  storageService,
  type StorageService,
} from "./storage.service";

const PDF_MAGIC_BYTES = Buffer.from("%PDF-", "ascii");

export function computeSha256(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

export function isValidPdfBuffer(buffer: Buffer): boolean {
  return (
    buffer.length >= PDF_MAGIC_BYTES.length &&
    buffer.subarray(0, PDF_MAGIC_BYTES.length).equals(PDF_MAGIC_BYTES)
  );
}

export interface BackupServiceDeps {
  db: typeof prisma;
  sourceStorage: Pick<
    StorageService,
    "listStoredPdfObjects" | "downloadObject" | "uploadObjectAtPath"
  >;
  backupStorage: BackupStorageAdapter;
  getRetentionDays: () => number;
  reportError: (error: unknown, context?: Record<string, unknown>) => void;
  logInfo: (payload: Record<string, unknown>) => void;
  maxRetries?: number;
  retryDelayMs?: number;
}

const defaultDeps: BackupServiceDeps = {
  db: prisma,
  sourceStorage: storageService,
  backupStorage: backupStorageService,
  getRetentionDays: () => env.BACKUP_RETENTION_DAYS,
  reportError: (err, context) => {
    captureBackendException(err, context);
  },
  logInfo: (payload) => {
    if (env.NODE_ENV !== "test") {
      console.log(JSON.stringify(payload));
    }
  },
  maxRetries: 3,
  retryDelayMs: 500,
};

async function withRetries<T>(
  fn: () => Promise<T>,
  maxRetries: number,
  retryDelayMs: number
): Promise<T> {
  let lastError: unknown;
  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;
      if (attempt < maxRetries && retryDelayMs > 0) {
        await new Promise((resolve) =>
          setTimeout(resolve, retryDelayMs * attempt)
        );
      }
    }
  }
  throw lastError;
}

export function createBackupService(deps: BackupServiceDeps = defaultDeps) {
  const maxRetries = deps.maxRetries ?? 3;
  const retryDelayMs = deps.retryDelayMs ?? 500;

  return {
    async getStatusSummary() {
      const configured = deps.backupStorage.isConfigured();
      const provider = deps.backupStorage.getProviderName();
      const retentionDays = deps.getRetentionDays();

      const [latestJob, totalManifests, protectedCount] = await Promise.all([
        deps.db.backupJob.findFirst({
          orderBy: { startedAt: "desc" },
        }),
        deps.db.backupManifest.count(),
        deps.db.backupManifest.count({ where: { isProtected: true } }),
      ]);

      return {
        configured,
        provider,
        retentionDays,
        latestJob,
        totalManifests,
        protectedCount,
      };
    },

    async listManifests(options: {
      page: number;
      limit: number;
      status?: BackupObjectStatus;
      sourceStoragePath?: string;
    }) {
      const where = {
        ...(options.status ? { status: options.status } : {}),
        ...(options.sourceStoragePath
          ? {
              sourceStoragePath: {
                contains: options.sourceStoragePath,
                mode: "insensitive" as const,
              },
            }
          : {}),
      };

      const [total, items] = await Promise.all([
        deps.db.backupManifest.count({ where }),
        deps.db.backupManifest.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip: (options.page - 1) * options.limit,
          take: options.limit,
        }),
      ]);

      return {
        items: items.map((m) => ({
          ...m,
          fileSize: Number(m.fileSize),
        })),
        pagination: {
          page: options.page,
          limit: options.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / options.limit)),
        },
      };
    },

    async runBackupJob(options: {
      triggerType: "scheduled" | "manual";
      triggeredBy?: string;
    }) {
      if (!deps.backupStorage.isConfigured()) {
        throw new AppError(
          503,
          "BACKUP_NOT_CONFIGURED",
          "Independent PDF backup storage is not configured."
        );
      }

      const startTime = Date.now();
      const retentionDays = deps.getRetentionDays();
      const provider = deps.backupStorage.getProviderName();

      const job = await deps.db.backupJob.create({
        data: {
          triggerType: options.triggerType,
          triggeredBy: options.triggeredBy ?? null,
          provider,
          status: "running",
        },
      });

      let totalObjects = 0;
      let backedUpCount = 0;
      let unchangedCount = 0;
      let missingCount = 0;
      let failedCount = 0;
      const errors: string[] = [];

      try {
        const sourceObjects = await deps.sourceStorage.listStoredPdfObjects();
        totalObjects = sourceObjects.length;

        const sourcePaths = sourceObjects.map((o) => o.storagePath);
        const resources = await deps.db.resource.findMany({
          where: { filePath: { in: sourcePaths } },
          select: { id: true, filePath: true },
        });
        const resourceByPath = new Map(
          resources.map((r) => [r.filePath, r.id])
        );

        // Also link historical PDF versions stored in ResourceVersion.filePath
        const unresolvedPaths = sourcePaths.filter(
          (p) => !resourceByPath.has(p)
        );
        if (unresolvedPaths.length > 0) {
          const versions = await deps.db.resourceVersion.findMany({
            where: { filePath: { in: unresolvedPaths } },
            orderBy: { createdAt: "desc" },
            select: { resourceId: true, filePath: true },
          });
          for (const v of versions) {
            if (!resourceByPath.has(v.filePath)) {
              resourceByPath.set(v.filePath, v.resourceId);
            }
          }
        }

        const now = new Date();
        const retainUntil = new Date(
          now.getTime() + retentionDays * 24 * 60 * 60 * 1000
        );

        for (const obj of sourceObjects) {
          const resourceId = resourceByPath.get(obj.storagePath) ?? null;

          try {
            const buffer = await withRetries(
              () => deps.sourceStorage.downloadObject(obj.storagePath),
              maxRetries,
              retryDelayMs
            );

            if (!isValidPdfBuffer(buffer)) {
              failedCount += 1;
              const msg = `Invalid PDF signature for ${obj.storagePath}`;
              errors.push(msg);
              await deps.db.backupManifest.create({
                data: {
                  jobId: job.id,
                  resourceId,
                  sourceStoragePath: obj.storagePath,
                  backupObjectKey: "",
                  fileSize: BigInt(buffer.length),
                  mimeType: obj.mimeType ?? "application/pdf",
                  sha256Checksum: computeSha256(buffer),
                  status: "failed",
                  retentionDays,
                  retainUntil,
                  isProtected: false,
                },
              });
              continue;
            }

            const sha256Checksum = computeSha256(buffer);
            const latestValidBackup = await deps.db.backupManifest.findFirst({
              where: {
                sourceStoragePath: obj.storagePath,
                status: "backed_up",
              },
              orderBy: { createdAt: "desc" },
            });

            if (
              latestValidBackup &&
              latestValidBackup.sha256Checksum === sha256Checksum &&
              Number(latestValidBackup.fileSize) === buffer.length
            ) {
              unchangedCount += 1;
              await deps.db.backupManifest.create({
                data: {
                  jobId: job.id,
                  resourceId,
                  sourceStoragePath: obj.storagePath,
                  backupObjectKey: latestValidBackup.backupObjectKey,
                  fileSize: BigInt(buffer.length),
                  mimeType: "application/pdf",
                  sha256Checksum,
                  status: "unchanged",
                  retentionDays,
                  retainUntil,
                  isProtected: latestValidBackup.isProtected,
                },
              });
              continue;
            }

            const timestampKey = now
              .toISOString()
              .replace(/[:.]/g, "-");
            const backupObjectKey = `backups/${obj.storagePath}/${timestampKey}-${sha256Checksum.slice(0, 12)}.pdf`;

            await withRetries(
              () =>
                deps.backupStorage.uploadObject(
                  backupObjectKey,
                  buffer,
                  "application/pdf",
                  {
                    "x-source-path": obj.storagePath,
                    "x-sha256": sha256Checksum,
                  }
                ),
              maxRetries,
              retryDelayMs
            );

            backedUpCount += 1;
            await deps.db.backupManifest.create({
              data: {
                jobId: job.id,
                resourceId,
                sourceStoragePath: obj.storagePath,
                backupObjectKey,
                fileSize: BigInt(buffer.length),
                mimeType: "application/pdf",
                sha256Checksum,
                status: "backed_up",
                retentionDays,
                retainUntil,
                isProtected: false,
              },
            });
          } catch (itemError) {
            const safeMsg = scrubSensitiveString(
              itemError instanceof Error ? itemError.message : "Unknown error"
            );
            const isMissing =
              itemError instanceof AppError &&
              itemError.code === "STORAGE_OBJECT_NOT_FOUND";

            if (isMissing) {
              missingCount += 1;
            } else {
              failedCount += 1;
            }
            errors.push(`${obj.storagePath}: ${safeMsg}`);

            await deps.db.backupManifest.create({
              data: {
                jobId: job.id,
                resourceId,
                sourceStoragePath: obj.storagePath,
                backupObjectKey: "",
                fileSize: BigInt(obj.fileSize ?? 0),
                mimeType: obj.mimeType ?? "application/pdf",
                sha256Checksum: "0".repeat(64),
                status: isMissing ? "missing_source" : "failed",
                retentionDays,
                retainUntil,
                isProtected: false,
              },
            });
          }
        }

        // Protect historical backups for objects deleted from source storage
        const activeSourceSet = new Set(sourcePaths);
        const previouslyBackedUp = await deps.db.backupManifest.findMany({
          where: { status: "backed_up" },
          distinct: ["sourceStoragePath"],
          orderBy: { createdAt: "desc" },
        });

        for (const prev of previouslyBackedUp) {
          if (!activeSourceSet.has(prev.sourceStoragePath)) {
            await deps.db.backupManifest.update({
              where: { id: prev.id },
              data: { isProtected: true },
            });
          }
        }

        // Retention cleanup: only delete expired backups when a newer backed_up version exists
        // AND no non-expired `unchanged` manifest still depends on this backupObjectKey.
        const expiredCandidates = await deps.db.backupManifest.findMany({
          where: {
            status: "backed_up",
            isProtected: false,
            retainUntil: { lt: now },
          },
          orderBy: { createdAt: "asc" },
        });

        for (const candidate of expiredCandidates) {
          const [newerCount, activeUnchangedRefs] = await Promise.all([
            deps.db.backupManifest.count({
              where: {
                sourceStoragePath: candidate.sourceStoragePath,
                status: "backed_up",
                createdAt: { gt: candidate.createdAt },
              },
            }),
            candidate.backupObjectKey
              ? deps.db.backupManifest.count({
                  where: {
                    backupObjectKey: candidate.backupObjectKey,
                    status: "unchanged",
                    retainUntil: { gte: now },
                  },
                })
              : Promise.resolve(0),
          ]);

          if (
            newerCount > 0 &&
            activeUnchangedRefs === 0 &&
            candidate.backupObjectKey
          ) {
            await deps.backupStorage.deleteObject(candidate.backupObjectKey);
            await deps.db.backupManifest.delete({
              where: { id: candidate.id },
            });
          }
        }

        const status: BackupJobStatus =
          failedCount === 0 && missingCount === 0
            ? "completed"
            : backedUpCount > 0 || unchangedCount > 0
              ? "partial"
              : totalObjects === 0
                ? "completed"
                : "failed";

        const durationMs = Date.now() - startTime;
        const completedJob = await deps.db.backupJob.update({
          where: { id: job.id },
          data: {
            status,
            totalObjects,
            backedUpCount,
            unchangedCount,
            missingCount,
            failedCount,
            durationMs,
            errorSummary:
              errors.length > 0
                ? scrubSensitiveString(errors.slice(0, 10).join("; "))
                : null,
            completedAt: new Date(),
          },
        });

        deps.logInfo({
          level: status === "completed" ? "info" : "warn",
          event: "pdf_backup_job_finished",
          jobId: completedJob.id,
          status,
          totalObjects,
          backedUpCount,
          unchangedCount,
          missingCount,
          failedCount,
          durationMs,
        });

        if (status !== "completed") {
          deps.reportError(
            new Error(`PDF backup job ${completedJob.id} finished with status ${status}`),
            {
              jobId: completedJob.id,
              status,
              failedCount,
              missingCount,
              durationMs,
            }
          );
        }

        return completedJob;
      } catch (fatalError) {
        const durationMs = Date.now() - startTime;
        const safeSummary = scrubSensitiveString(
          fatalError instanceof Error ? fatalError.message : "Backup job failed"
        );

        const failedJob = await deps.db.backupJob.update({
          where: { id: job.id },
          data: {
            status: "failed",
            totalObjects,
            backedUpCount,
            unchangedCount,
            missingCount,
            failedCount,
            durationMs,
            errorSummary: safeSummary,
            completedAt: new Date(),
          },
        });

        deps.reportError(fatalError, {
          jobId: failedJob.id,
          status: "failed",
          durationMs,
        });

        return failedJob;
      }
    },

    async restoreFromManifest(
      manifestId: string,
      options: { overwriteNewer?: boolean; actorId?: string }
    ) {
      if (!deps.backupStorage.isConfigured()) {
        throw new AppError(
          503,
          "BACKUP_NOT_CONFIGURED",
          "Independent PDF backup storage is not configured."
        );
      }

      const manifest = await deps.db.backupManifest.findUnique({
        where: { id: manifestId },
      });

      if (!manifest || !manifest.backupObjectKey) {
        throw new AppError(
          404,
          "BACKUP_MANIFEST_NOT_FOUND",
          "Recoverable backup manifest entry not found."
        );
      }

      const backupBuffer = await deps.backupStorage.downloadObject(
        manifest.backupObjectKey
      );
      const actualSha256 = computeSha256(backupBuffer);

      if (actualSha256 !== manifest.sha256Checksum) {
        deps.reportError(
          new Error(`Backup checksum mismatch for manifest ${manifest.id}`),
          { manifestId: manifest.id }
        );
        throw new AppError(
          422,
          "BACKUP_CHECKSUM_MISMATCH",
          "Backup object failed SHA-256 integrity verification and cannot be restored."
        );
      }

      if (!isValidPdfBuffer(backupBuffer)) {
        throw new AppError(
          422,
          "BACKUP_INVALID_PDF",
          "Backup object is not a valid PDF file."
        );
      }

      // Check if a different file currently exists at target path
      let existingDifferent = false;
      try {
        const currentBuffer = await deps.sourceStorage.downloadObject(
          manifest.sourceStoragePath
        );
        if (computeSha256(currentBuffer) !== manifest.sha256Checksum) {
          existingDifferent = true;
        }
      } catch (err) {
        if (
          !(
            err instanceof AppError &&
            err.code === "STORAGE_OBJECT_NOT_FOUND"
          )
        ) {
          throw err;
        }
      }

      if (existingDifferent && !options.overwriteNewer) {
        throw new AppError(
          409,
          "NEWER_FILE_EXISTS",
          "A different file already exists at the target storage path. Confirm overwriteNewer=true to replace it."
        );
      }

      await deps.sourceStorage.uploadObjectAtPath(
        manifest.sourceStoragePath,
        backupBuffer,
        true
      );

      // Verify restored file integrity
      const restoredBuffer = await deps.sourceStorage.downloadObject(
        manifest.sourceStoragePath
      );
      if (computeSha256(restoredBuffer) !== manifest.sha256Checksum) {
        throw new AppError(
          500,
          "RESTORE_VERIFICATION_FAILED",
          "Restored file failed post-upload SHA-256 verification."
        );
      }

      const updatedManifest = await deps.db.backupManifest.update({
        where: { id: manifest.id },
        data: { restoredAt: new Date() },
      });

      deps.logInfo({
        level: "info",
        event: "pdf_backup_restored",
        manifestId: manifest.id,
        sourceStoragePath: manifest.sourceStoragePath,
        actorId: options.actorId ?? null,
      });

      return {
        ...updatedManifest,
        fileSize: Number(updatedManifest.fileSize),
      };
    },
  };
}

export const backupService = createBackupService();
export type BackupService = ReturnType<typeof createBackupService>;
