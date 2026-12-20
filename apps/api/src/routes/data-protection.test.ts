import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, it } from "node:test";
import { Prisma } from "@prisma/client";
import express from "express";
import request from "supertest";
import { prisma } from "../config/prisma";
import {
  createAuthenticateMiddleware,
  type AuthDependencies,
} from "../middleware/authenticate";
import { errorHandler } from "../middleware/errorHandler";
import { notFoundHandler } from "../middleware/notFoundHandler";
import { createBackupRouter } from "./backup.routes";
import { createResourceRouter } from "./resource.routes";
import {
  computeSha256,
  createBackupService,
  type BackupServiceDeps,
} from "../services/backup.service";
import type { BackupStorageAdapter } from "../services/backupStorage.service";
import { questionService } from "../services/question.service";
import { quizService } from "../services/quiz.service";
import { resourceService } from "../services/resource.service";
import { storageService } from "../services/storage.service";
import { resolveRestoredSlug } from "../utils/archival";

const VALID_PDF_V1 = Buffer.from("%PDF-1.4\nSample UPSC Notes v1\n%%EOF", "ascii");
const VALID_PDF_V2 = Buffer.from("%PDF-1.4\nSample UPSC Notes v2\n%%EOF", "ascii");
const CORRUPTED_FILE = Buffer.from("NOT_A_PDF_BINARY", "ascii");

function createMockBackupHarness(options?: {
  retentionDays?: number;
  failUploadTimes?: number;
  configured?: boolean;
  historicalVersions?: Array<{ resourceId: string; filePath: string }>;
}) {
  const sourceObjects = new Map<string, Buffer>();
  const backupObjects = new Map<string, Buffer>();
  const jobs: Array<Record<string, unknown>> = [];
  const manifests: Array<Record<string, unknown>> = [];
  const reportedErrors: Array<{ error: unknown; context?: Record<string, unknown> }> = [];
  const logs: Array<Record<string, unknown>> = [];

  let uploadAttemptsRemaining = options?.failUploadTimes ?? 0;

  const mockDb = {
    backupJob: {
      async create({ data }: { data: Record<string, unknown> }) {
        const job = {
          id: randomUUID(),
          ...data,
          totalObjects: 0,
          backedUpCount: 0,
          unchangedCount: 0,
          missingCount: 0,
          failedCount: 0,
          durationMs: null,
          errorSummary: null,
          startedAt: new Date(),
          completedAt: null,
        };
        jobs.push(job);
        return job;
      },
      async update({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) {
        const job = jobs.find((j) => j.id === where.id);
        if (!job) throw new Error("Job not found");
        Object.assign(job, data);
        return job;
      },
      async findFirst() {
        return jobs[jobs.length - 1] ?? null;
      },
    },
    backupManifest: {
      async create({ data }: { data: Record<string, unknown> }) {
        const manifest = {
          id: randomUUID(),
          ...data,
          restoredAt: null,
          createdAt: new Date(),
        };
        manifests.push(manifest);
        return manifest;
      },
      async findFirst({ where }: { where: Record<string, unknown> }) {
        const matches = manifests.filter((m) => {
          if (where.sourceStoragePath && m.sourceStoragePath !== where.sourceStoragePath) {
            return false;
          }
          if (where.status && m.status !== where.status) {
            return false;
          }
          return true;
        });
        return matches[matches.length - 1] ?? null;
      },
      async findMany({
        where,
        distinct,
      }: {
        where?: Record<string, unknown>;
        distinct?: string[];
      }) {
        let filtered = [...manifests];
        if (where?.status) {
          filtered = filtered.filter((m) => m.status === where.status);
        }
        if (where?.isProtected !== undefined) {
          filtered = filtered.filter((m) => m.isProtected === where.isProtected);
        }
        if (where?.retainUntil && typeof where.retainUntil === "object") {
          const lt = (where.retainUntil as { lt?: Date }).lt;
          if (lt) {
            filtered = filtered.filter(
              (m) => (m.retainUntil as Date).getTime() < lt.getTime()
            );
          }
        }
        if (distinct?.includes("sourceStoragePath")) {
          const seen = new Set<string>();
          filtered = filtered.filter((m) => {
            const p = m.sourceStoragePath as string;
            if (seen.has(p)) return false;
            seen.add(p);
            return true;
          });
        }
        return filtered;
      },
      async count({ where }: { where?: Record<string, unknown> } = {}) {
        if (!where) return manifests.length;
        return manifests.filter((m) => {
          if (where.isProtected !== undefined && m.isProtected !== where.isProtected) {
            return false;
          }
          if (
            where.sourceStoragePath &&
            m.sourceStoragePath !== where.sourceStoragePath
          ) {
            return false;
          }
          if (
            where.backupObjectKey &&
            m.backupObjectKey !== where.backupObjectKey
          ) {
            return false;
          }
          if (where.status && m.status !== where.status) {
            return false;
          }
          if (where.retainUntil && typeof where.retainUntil === "object") {
            const gte = (where.retainUntil as { gte?: Date }).gte;
            if (gte && (m.retainUntil as Date).getTime() < gte.getTime()) {
              return false;
            }
          }
          if (where.createdAt && typeof where.createdAt === "object") {
            const gt = (where.createdAt as { gt?: Date }).gt;
            if (gt && (m.createdAt as Date).getTime() <= gt.getTime()) {
              return false;
            }
          }
          return true;
        }).length;
      },
      async findUnique({ where }: { where: { id: string } }) {
        return manifests.find((m) => m.id === where.id) ?? null;
      },
      async update({
        where,
        data,
      }: {
        where: { id: string };
        data: Record<string, unknown>;
      }) {
        const m = manifests.find((item) => item.id === where.id);
        if (!m) throw new Error("Manifest not found");
        Object.assign(m, data);
        return m;
      },
      async delete({ where }: { where: { id: string } }) {
        const idx = manifests.findIndex((item) => item.id === where.id);
        if (idx >= 0) manifests.splice(idx, 1);
      },
    },
    resource: {
      async findMany() {
        return [];
      },
    },
    resourceVersion: {
      async findMany() {
        return options?.historicalVersions ?? [];
      },
    },
  };

  const backupStorage: BackupStorageAdapter = {
    isConfigured: () => options?.configured ?? true,
    getProviderName: () => "cloudflare_r2",
    async uploadObject(key, body) {
      if (uploadAttemptsRemaining > 0) {
        uploadAttemptsRemaining -= 1;
        throw new Error("Transient R2 network timeout");
      }
      backupObjects.set(key, Buffer.from(body));
    },
    async downloadObject(key) {
      const buf = backupObjects.get(key);
      if (!buf) throw new Error("Backup object not found");
      return Buffer.from(buf);
    },
    async deleteObject(key) {
      backupObjects.delete(key);
    },
  };

  const deps: BackupServiceDeps = {
    db: mockDb as unknown as BackupServiceDeps["db"],
    sourceStorage: {
      async listStoredPdfObjects() {
        return Array.from(sourceObjects.entries()).map(([storagePath, buf]) => ({
          storagePath,
          fileSize: buf.length,
          mimeType: "application/pdf",
        }));
      },
      async downloadObject(storagePath) {
        const buf = sourceObjects.get(storagePath);
        if (!buf) {
          const { AppError } = await import("../middleware/errorHandler");
          throw new AppError(404, "STORAGE_OBJECT_NOT_FOUND", "Not found");
        }
        return Buffer.from(buf);
      },
      async uploadObjectAtPath(storagePath, buffer) {
        sourceObjects.set(storagePath, Buffer.from(buffer));
      },
    },
    backupStorage,
    getRetentionDays: () => options?.retentionDays ?? 30,
    reportError: (error, context) => {
      reportedErrors.push({ error, context });
    },
    logInfo: (payload) => {
      logs.push(payload);
    },
    maxRetries: 3,
    retryDelayMs: 0,
  };

  return {
    service: createBackupService(deps),
    sourceObjects,
    backupObjects,
    jobs,
    manifests,
    reportedErrors,
    logs,
  };
}

describe("Data Protection, Archival, and PDF Backup System", () => {
  it("resolves slug conflicts deterministically when restoring archived content", async () => {
    const taken = new Set(["polity-notes", "polity-notes-restored-1"]);
    const resolved = await resolveRestoredSlug("polity-notes", async (slug) =>
      taken.has(slug)
    );
    assert.equal(resolved, "polity-notes-restored-2");
  });

  it("performs idempotent backups, detects file changes, and preserves historical versions", async () => {
    const harness = createMockBackupHarness();
    const path1 = "resources/2026/12/polity-notes.pdf";
    harness.sourceObjects.set(path1, VALID_PDF_V1);

    // First run -> backed_up
    const job1 = await harness.service.runBackupJob({ triggerType: "manual" });
    assert.equal(job1.status, "completed");
    assert.equal(job1.backedUpCount, 1);
    assert.equal(job1.unchangedCount, 0);
    assert.equal(harness.backupObjects.size, 1);

    // Second run with same file -> unchanged (no duplicate upload)
    const job2 = await harness.service.runBackupJob({ triggerType: "scheduled" });
    assert.equal(job2.status, "completed");
    assert.equal(job2.backedUpCount, 0);
    assert.equal(job2.unchangedCount, 1);
    assert.equal(harness.backupObjects.size, 1);

    // Replace file with v2 -> new historical backup version created
    harness.sourceObjects.set(path1, VALID_PDF_V2);
    const job3 = await harness.service.runBackupJob({ triggerType: "scheduled" });
    assert.equal(job3.status, "completed");
    assert.equal(job3.backedUpCount, 1);
    assert.equal(harness.backupObjects.size, 2);
  });

  it("retries transient upload failures and succeeds without corrupting manifest", async () => {
    const harness = createMockBackupHarness({ failUploadTimes: 2 });
    harness.sourceObjects.set("resources/2026/12/retry.pdf", VALID_PDF_V1);

    const job = await harness.service.runBackupJob({ triggerType: "scheduled" });
    assert.equal(job.status, "completed");
    assert.equal(job.backedUpCount, 1);
    assert.equal(harness.backupObjects.size, 1);
  });

  it("detects corrupted source PDFs and reports partial/failed status to monitoring", async () => {
    const harness = createMockBackupHarness();
    harness.sourceObjects.set("resources/2026/12/corrupt.pdf", CORRUPTED_FILE);

    const job = await harness.service.runBackupJob({ triggerType: "scheduled" });
    assert.equal(job.status, "failed");
    assert.equal(job.failedCount, 1);
    assert.equal(harness.reportedErrors.length, 1);
    assert.equal(harness.backupObjects.size, 0);
  });

  it("protects deleted source files from retention pruning and never deletes the only recoverable copy", async () => {
    const harness = createMockBackupHarness({ retentionDays: 30 });
    const path = "resources/2026/12/deleted-later.pdf";
    harness.sourceObjects.set(path, VALID_PDF_V1);

    await harness.service.runBackupJob({ triggerType: "scheduled" });
    assert.equal(harness.manifests.length, 1);

    // Simulate retention expiry on the ONLY copy
    harness.manifests[0]!.retainUntil = new Date(Date.now() - 10_000);
    // Simulate source deletion
    harness.sourceObjects.delete(path);

    await harness.service.runBackupJob({ triggerType: "scheduled" });
    // Copy must still exist and be marked isProtected = true
    assert.equal(harness.manifests[0]!.isProtected, true);
    assert.equal(harness.backupObjects.size, 1);
  });

  it("verifies SHA-256 on restore, rejects corrupted backups, and requires confirmation to overwrite newer files", async () => {
    const harness = createMockBackupHarness();
    const path = "resources/2026/12/restore-test.pdf";
    harness.sourceObjects.set(path, VALID_PDF_V1);

    await harness.service.runBackupJob({ triggerType: "manual" });
    const manifest = harness.manifests.find((m) => m.status === "backed_up")!;
    const manifestId = manifest.id as string;
    const backupKey = manifest.backupObjectKey as string;

    // 1. Source replaced with newer file -> overwriteNewer=false must return 409 NEWER_FILE_EXISTS
    harness.sourceObjects.set(path, VALID_PDF_V2);
    await assert.rejects(
      () =>
        harness.service.restoreFromManifest(manifestId, {
          overwriteNewer: false,
        }),
      (err: unknown) => (err as { code?: string }).code === "NEWER_FILE_EXISTS"
    );

    // 2. With overwriteNewer=true -> restores v1 and verifies SHA-256
    const restored = await harness.service.restoreFromManifest(manifestId, {
      overwriteNewer: true,
      actorId: "tech-admin-1",
    });
    assert.ok(restored.restoredAt);
    assert.equal(
      computeSha256(harness.sourceObjects.get(path)!),
      computeSha256(VALID_PDF_V1)
    );

    // 3. Corrupt backup object -> restore must fail with BACKUP_CHECKSUM_MISMATCH
    harness.backupObjects.set(backupKey, CORRUPTED_FILE);
    await assert.rejects(
      () =>
        harness.service.restoreFromManifest(manifestId, {
          overwriteNewer: true,
        }),
      (err: unknown) =>
        (err as { code?: string }).code === "BACKUP_CHECKSUM_MISMATCH"
    );
  });

  it("enforces technical_admin authorization on backup execution & restore routes", async () => {
    const harness = createMockBackupHarness({ configured: false });
    const authDeps: AuthDependencies = {
      verifyToken: async (token: string) => {
        if (token === "educator-token") {
          return { id: "edu-1", email: "edu@example.com" };
        }
        if (token === "admin-token") {
          return { id: "adm-1", email: "adm@example.com" };
        }
        return null;
      },
      findProfile: async (id: string) => {
        if (id === "edu-1") {
          return { id: "edu-1", fullName: "Educator", role: "educator", isActive: true };
        }
        if (id === "adm-1") {
          return {
            id: "adm-1",
            fullName: "Tech Admin",
            role: "technical_admin",
            isActive: true,
          };
        }
        return null;
      },
    };

    const app = express();
    app.use(express.json());
    app.use(
      "/api/v1/backups",
      createBackupRouter(harness.service, createAuthenticateMiddleware(authDeps))
    );
    app.use(notFoundHandler);
    app.use(errorHandler);

    // Unauthenticated
    const unauth = await request(app).get("/api/v1/backups/status");
    assert.equal(unauth.status, 401);

    // Educator can read status
    const eduStatus = await request(app)
      .get("/api/v1/backups/status")
      .set("Authorization", "Bearer educator-token");
    assert.equal(eduStatus.status, 200);
    assert.equal(eduStatus.body.data.configured, false);

    // Educator cannot trigger manual backup (technical_admin only)
    const eduRun = await request(app)
      .post("/api/v1/backups/run")
      .set("Authorization", "Bearer educator-token");
    assert.equal(eduRun.status, 403);

    // Technical admin gets clean 503 BACKUP_NOT_CONFIGURED when credentials are absent
    const adminRun = await request(app)
      .post("/api/v1/backups/run")
      .set("Authorization", "Bearer admin-token");
    assert.equal(adminRun.status, 503);
    assert.equal(adminRun.body.error.code, "BACKUP_NOT_CONFIGURED");
  });

  it("retains backed_up object while non-expired unchanged manifests reference it and links historical ResourceVersion paths", async () => {
    const historicalPath = "resources/2026/12/historical-v1.pdf";
    const orphanPath = "resources/2026/12/orphan.pdf";
    const harness = createMockBackupHarness({
      retentionDays: 30,
      historicalVersions: [
        { resourceId: "res-hist-1", filePath: historicalPath },
      ],
    });
    harness.sourceObjects.set(historicalPath, VALID_PDF_V1);
    harness.sourceObjects.set(orphanPath, VALID_PDF_V1);

    // Job 1: creates backed_up manifests
    await harness.service.runBackupJob({ triggerType: "scheduled" });
    const histBackedUp = harness.manifests.find(
      (m) => m.sourceStoragePath === historicalPath && m.status === "backed_up"
    )!;
    const orphanBackedUp = harness.manifests.find(
      (m) => m.sourceStoragePath === orphanPath && m.status === "backed_up"
    )!;
    assert.equal(histBackedUp.resourceId, "res-hist-1");
    assert.equal(orphanBackedUp.resourceId, null);

    // Job 2: creates non-expired unchanged manifest referencing histBackedUp.backupObjectKey
    await harness.service.runBackupJob({ triggerType: "scheduled" });
    const unchangedManifest = harness.manifests.find(
      (m) => m.sourceStoragePath === historicalPath && m.status === "unchanged"
    )!;
    assert.ok(unchangedManifest);

    // Expire Job 1's backed_up manifest and upload v2 so newerCount > 0
    histBackedUp.retainUntil = new Date(Date.now() - 10_000);
    harness.sourceObjects.set(historicalPath, VALID_PDF_V2);
    await harness.service.runBackupJob({ triggerType: "scheduled" });

    // Key from Job 1 MUST still exist because unchangedManifest (Job 2) is not expired
    assert.equal(
      harness.backupObjects.has(histBackedUp.backupObjectKey as string),
      true
    );

    // Restoring from the unchanged manifest must succeed
    const restored = await harness.service.restoreFromManifest(
      unchangedManifest.id as string,
      { overwriteNewer: true }
    );
    assert.ok(restored.restoredAt);
    assert.equal(
      computeSha256(harness.sourceObjects.get(historicalPath)!),
      computeSha256(VALID_PDF_V1)
    );
  });

  it("rejects publishing archived questions, archived quizzes, and quizzes containing archived questions", async () => {
    const origQuestionFind = prisma.question.findUnique;
    const origQuizFind = prisma.quiz.findUnique;

    try {
      (prisma.question as unknown as { findUnique: unknown }).findUnique = async () => ({
        id: "q-arch-1",
        deletedAt: new Date(),
        questionText: "Sample",
        options: [],
        categories: [{ categoryId: "cat-1" }],
      });

      await assert.rejects(
        () => questionService.publishQuestion("q-arch-1"),
        (err: unknown) => (err as { code?: string }).code === "QUESTION_ARCHIVED"
      );

      (prisma.quiz as unknown as { findUnique: unknown }).findUnique = async () => ({
        id: "quiz-arch-1",
        deletedAt: new Date(),
        title: "Mock Test",
        durationMinutes: 60,
        categories: [{ categoryId: "cat-1" }],
        quizQuestions: [],
      });

      await assert.rejects(
        () => quizService.publishQuiz("quiz-arch-1"),
        (err: unknown) => (err as { code?: string }).code === "QUIZ_ARCHIVED"
      );

      (prisma.quiz as unknown as { findUnique: unknown }).findUnique = async () => ({
        id: "quiz-active-1",
        deletedAt: null,
        title: "Mock Test",
        durationMinutes: 60,
        categories: [{ categoryId: "cat-1" }],
        quizQuestions: [
          { question: { id: "q-1", status: "published", deletedAt: new Date() } },
        ],
      });

      await assert.rejects(
        () => quizService.publishQuiz("quiz-active-1"),
        (err: unknown) =>
          (err as { code?: string }).code === "PUBLISH_VALIDATION_FAILED"
      );
    } finally {
      (prisma.question as unknown as { findUnique: unknown }).findUnique = origQuestionFind;
      (prisma.quiz as unknown as { findUnique: unknown }).findUnique = origQuizFind;
    }
  });

  it("returns 400 VALIDATION_ERROR for invalid UUIDs on resource version restore", async () => {
    const authDeps: AuthDependencies = {
      verifyToken: async () => ({ id: "adm-1", email: "adm@example.com" }),
      findProfile: async () => ({
        id: "adm-1",
        fullName: "Tech Admin",
        role: "technical_admin",
        isActive: true,
      }),
    };

    const app = express();
    app.use(express.json());
    app.use(
      "/api/v1/resources",
      createResourceRouter(resourceService, createAuthenticateMiddleware(authDeps))
    );
    app.use(notFoundHandler);
    app.use(errorHandler);

    const res = await request(app)
      .post("/api/v1/resources/not-a-uuid/versions/also-bad/restore")
      .set("Authorization", "Bearer admin-token");

    assert.equal(res.status, 400);
    assert.equal(res.body.error.code, "VALIDATION_ERROR");
  });

  it("maps concurrent ResourceVersion P2002 conflict to 409 RESOURCE_VERSION_CONFLICT and cleans up newly uploaded file", async () => {
    const origTx = prisma.$transaction;
    const origRemove = storageService.removeStoredFile;
    const removedPaths: string[] = [];

    try {
      (prisma as unknown as { $transaction: unknown }).$transaction = async (
        cb: (tx: unknown) => Promise<unknown>
      ) => {
        const mockTx = {
          resource: {
            findUnique: async () => ({
              id: "11111111-1111-4111-8111-111111111111",
              filePath: "resources/2026/12/old-v1.pdf",
              fileName: "old-v1.pdf",
              fileType: "application/pdf",
              fileSize: BigInt(100),
              uploadedBy: "admin-1",
            }),
          },
          resourceVersion: {
            findFirst: async () => ({ versionNumber: 1 }),
            updateMany: async () => ({ count: 1 }),
            create: async () => {
              throw new Prisma.PrismaClientKnownRequestError(
                "Unique constraint failed",
                {
                  code: "P2002",
                  clientVersion: "6.4.1",
                  meta: { target: ["resource_id", "version_number"] },
                }
              );
            },
          },
        };
        return cb(mockTx);
      };
      (storageService as unknown as { removeStoredFile: unknown }).removeStoredFile =
        async (filePath: string) => {
          removedPaths.push(filePath);
        };

      const newUploadPath = "resources/2026/12/new-concurrent.pdf";
      await assert.rejects(
        () =>
          resourceService.updateResource(
            "11111111-1111-4111-8111-111111111111",
            { filePath: newUploadPath }
          ),
        (err: unknown) =>
          (err as { code?: string }).code === "RESOURCE_VERSION_CONFLICT"
      );

      assert.deepEqual(removedPaths, [newUploadPath]);
    } finally {
      (prisma as unknown as { $transaction: unknown }).$transaction = origTx;
      (storageService as unknown as { removeStoredFile: unknown }).removeStoredFile =
        origRemove;
    }
  });
});
