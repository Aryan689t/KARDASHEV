-- CreateEnum
CREATE TYPE "public"."BackupJobStatus" AS ENUM ('running', 'completed', 'partial', 'failed');

-- CreateEnum
CREATE TYPE "public"."BackupObjectStatus" AS ENUM ('backed_up', 'unchanged', 'missing_source', 'failed', 'deleted_source');

-- AlterTable: soft-deletion / archival metadata on CMS content tables
ALTER TABLE "public"."articles"
ADD COLUMN "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN "deleted_by" UUID;

ALTER TABLE "public"."resources"
ADD COLUMN "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN "deleted_by" UUID;

ALTER TABLE "public"."videos"
ADD COLUMN "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN "deleted_by" UUID;

ALTER TABLE "public"."updates"
ADD COLUMN "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN "deleted_by" UUID;

ALTER TABLE "public"."quizzes"
ADD COLUMN "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN "deleted_by" UUID;

ALTER TABLE "public"."questions"
ADD COLUMN "deleted_at" TIMESTAMPTZ(6),
ADD COLUMN "deleted_by" UUID;

-- CreateIndex
CREATE INDEX "articles_deleted_at_idx" ON "public"."articles"("deleted_at");
CREATE INDEX "resources_deleted_at_idx" ON "public"."resources"("deleted_at");
CREATE INDEX "videos_deleted_at_idx" ON "public"."videos"("deleted_at");
CREATE INDEX "updates_deleted_at_idx" ON "public"."updates"("deleted_at");
CREATE INDEX "quizzes_deleted_at_idx" ON "public"."quizzes"("deleted_at");
CREATE INDEX "questions_deleted_at_idx" ON "public"."questions"("deleted_at");

-- AddForeignKey (deleted_by -> profiles.id, ON DELETE SET NULL)
ALTER TABLE "public"."articles" ADD CONSTRAINT "articles_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "public"."resources" ADD CONSTRAINT "resources_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "public"."videos" ADD CONSTRAINT "videos_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "public"."updates" ADD CONSTRAINT "updates_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "public"."quizzes" ADD CONSTRAINT "quizzes_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "public"."questions" ADD CONSTRAINT "questions_deleted_by_fkey" FOREIGN KEY ("deleted_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: resource_versions
CREATE TABLE "public"."resource_versions" (
    "id" UUID NOT NULL,
    "resource_id" UUID NOT NULL,
    "version_number" INTEGER NOT NULL,
    "file_path" TEXT NOT NULL,
    "file_name" VARCHAR(255) NOT NULL,
    "file_type" VARCHAR(50) NOT NULL,
    "file_size" BIGINT NOT NULL,
    "sha256_checksum" VARCHAR(64),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "uploaded_by" UUID NOT NULL,
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resource_versions_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "resource_versions_resource_id_is_active_idx" ON "public"."resource_versions"("resource_id", "is_active");
CREATE UNIQUE INDEX "resource_versions_resource_id_version_number_key" ON "public"."resource_versions"("resource_id", "version_number");

-- AddForeignKey
ALTER TABLE "public"."resource_versions" ADD CONSTRAINT "resource_versions_resource_id_fkey" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "public"."resource_versions" ADD CONSTRAINT "resource_versions_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "public"."profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Backfill initial version 1 for existing resources
INSERT INTO "public"."resource_versions" (
    "id",
    "resource_id",
    "version_number",
    "file_path",
    "file_name",
    "file_type",
    "file_size",
    "sha256_checksum",
    "is_active",
    "uploaded_by",
    "created_at"
)
SELECT
    gen_random_uuid(),
    r."id",
    1,
    r."file_path",
    r."file_name",
    r."file_type",
    r."file_size",
    NULL,
    true,
    r."uploaded_by",
    r."created_at"
FROM "public"."resources" r
WHERE NOT EXISTS (
    SELECT 1 FROM "public"."resource_versions" rv WHERE rv."resource_id" = r."id"
);

-- CreateTable: backup_jobs
CREATE TABLE "public"."backup_jobs" (
    "id" UUID NOT NULL,
    "trigger_type" VARCHAR(30) NOT NULL,
    "triggered_by" UUID,
    "provider" VARCHAR(50) NOT NULL,
    "status" "public"."BackupJobStatus" NOT NULL DEFAULT 'running',
    "total_objects" INTEGER NOT NULL DEFAULT 0,
    "backed_up_count" INTEGER NOT NULL DEFAULT 0,
    "unchanged_count" INTEGER NOT NULL DEFAULT 0,
    "missing_count" INTEGER NOT NULL DEFAULT 0,
    "failed_count" INTEGER NOT NULL DEFAULT 0,
    "duration_ms" INTEGER,
    "error_summary" TEXT,
    "started_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMPTZ(6),

    CONSTRAINT "backup_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "backup_jobs_status_started_at_idx" ON "public"."backup_jobs"("status", "started_at");

-- AddForeignKey
ALTER TABLE "public"."backup_jobs" ADD CONSTRAINT "backup_jobs_triggered_by_fkey" FOREIGN KEY ("triggered_by") REFERENCES "public"."profiles"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- CreateTable: backup_manifests
CREATE TABLE "public"."backup_manifests" (
    "id" UUID NOT NULL,
    "job_id" UUID NOT NULL,
    "resource_id" UUID,
    "source_storage_path" TEXT NOT NULL,
    "backup_object_key" TEXT NOT NULL,
    "file_size" BIGINT NOT NULL,
    "mime_type" VARCHAR(100) NOT NULL,
    "sha256_checksum" VARCHAR(64) NOT NULL,
    "status" "public"."BackupObjectStatus" NOT NULL,
    "retention_days" INTEGER NOT NULL DEFAULT 30,
    "retain_until" TIMESTAMPTZ(6) NOT NULL,
    "is_protected" BOOLEAN NOT NULL DEFAULT false,
    "restored_at" TIMESTAMPTZ(6),
    "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backup_manifests_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "backup_manifests_source_storage_path_created_at_idx" ON "public"."backup_manifests"("source_storage_path", "created_at");
CREATE INDEX "backup_manifests_sha256_checksum_idx" ON "public"."backup_manifests"("sha256_checksum");
CREATE INDEX "backup_manifests_retain_until_idx" ON "public"."backup_manifests"("retain_until");

-- AddForeignKey
ALTER TABLE "public"."backup_manifests" ADD CONSTRAINT "backup_manifests_job_id_fkey" FOREIGN KEY ("job_id") REFERENCES "public"."backup_jobs"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Enable Row Level Security on new public-schema tables (service-role / postgres bypasses RLS)
ALTER TABLE "public"."resource_versions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."backup_jobs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."backup_manifests" ENABLE ROW LEVEL SECURITY;
