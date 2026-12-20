import { prisma } from "../config/prisma";
import { initBackendSentry } from "../config/sentry";
import { backupService } from "../services/backup.service";
import { backupStorageService } from "../services/backupStorage.service";

async function main(): Promise<void> {
  initBackendSentry();

  if (!backupStorageService.isConfigured()) {
    console.log(
      JSON.stringify({
        level: "warn",
        timestamp: new Date().toISOString(),
        event: "pdf_backup_worker_skipped",
        reason: "Independent backup storage is not configured.",
      })
    );
    await prisma.$disconnect();
    process.exit(0);
  }

  try {
    const job = await backupService.runBackupJob({
      triggerType: "scheduled",
    });

    await prisma.$disconnect();
    process.exit(job.status === "failed" ? 1 : 0);
  } catch (error) {
    console.error(
      JSON.stringify({
        level: "error",
        timestamp: new Date().toISOString(),
        event: "pdf_backup_worker_fatal",
        message: error instanceof Error ? error.message : "Unknown error",
      })
    );
    await prisma.$disconnect();
    process.exit(1);
  }
}

void main();
