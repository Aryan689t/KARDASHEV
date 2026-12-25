# Kardashev SK Academy — Disaster Recovery & Data Protection Runbook

> **Operational Notice:** This document defines internal recovery procedures, RPO/RTO targets, and architecture. Internal targets are operational goals, **not** guaranteed third-party provider SLAs. Never place real secrets, passwords, or DSNs in this document or Git.

---

## 1. Architecture Overview

```mermaid
flowchart LR
    Admin[Admin CMS] -->|1. Upload PDF| API[Express API]
    API -->|2. Store & SHA-256| SupaStorage[(Supabase Storage: study-resources)]
    API -->|3. Record Resource + ResourceVersion| SupaDB[(Supabase PostgreSQL)]
    Cron[Render Cron / Manual Trigger] -->|4. Enumerate & Verify PDFs| Worker[PDF Backup Worker]
    Worker -->|5. Download & Check SHA-256| SupaStorage
    Worker -->|6. Upload Versioned Copy| R2[(Cloudflare R2 / S3-Compatible)]
    Worker -->|7. Write BackupJob + BackupManifest| SupaDB
    Worker -->|8. Alerts on Partial/Failed| Sentry[Sentry + JSON Logs]
```

### Independent Storage Provider Selection: Cloudflare R2

- **Selected Provider:** **Cloudflare R2** (S3-compatible via `@aws-sdk/client-s3`).
- **Why Cloudflare R2 for Kardashev:**
  - **Zero egress fees** when downloading/verifying/restoring PDFs.
  - **10 GB/month free storage** tier, ideal for an early-stage UPSC academy.
  - **S3-compatible API**, allowing seamless migration to Amazon S3 (`BACKUP_PROVIDER=s3_compatible`) if requirements change.

---

## 2. RPO, RTO, and Retention Targets

| Metric | Internal Target | Notes |
|---|---|---|
| **Database RPO** | 24 hours | Requires Supabase Pro daily backups or scheduled encrypted `pg_dump` |
| **PDF RPO** | 24 hours | Daily scheduled `backup:pdfs` worker run |
| **RTO** | 4–8 hours | Time to restore DB/Storage/Render services from backups |
| **Backup Verification** | Daily | Inspect `/admin/backups` or Sentry alerts |
| **Restore Testing** | Monthly | Non-destructive restore drill to a scratch database/path |
| **PDF Backup Retention** | Minimum 30 days | Configurable via `BACKUP_RETENTION_DAYS`; only copy is never auto-pruned |

---

## 3. Backup Worker & Scheduling (Render)

- **CLI Command (Render Cron Job):**
  - Build command: `npm install && npm run build --workspace=apps/api`
  - Cron command: `npm run backup:pdfs --workspace=apps/api`
  - Recommended schedule: `0 20 * * *` (01:30 IST daily, low-traffic window)
- **HTTP Cron Endpoint (Alternative):**
  - `POST /api/v1/backups/cron` with header `X-Backup-Cron-Secret: <BACKUP_CRON_SECRET>`
- **Idempotency & Retention Rules:**
  - Unchanged PDFs (matching `sha256Checksum` + `fileSize`) are recorded as `unchanged` without re-uploading.
  - Replaced PDFs create new timestamped backup keys (`backups/<sourcePath>/<timestamp>-<sha256>.pdf`), preserving historical versions.
  - Deleted source PDFs are flagged `isProtected = true` on their latest valid backup so the only recoverable copy is never automatically deleted.
  - Expired backups (`retainUntil < now`) are pruned **only** if `isProtected === false` and at least one newer `backed_up` manifest exists.

---

## 4. Recovery Procedures

### A. Accidental CMS Content Deletion
1. Open the relevant Admin CMS page (`/admin/current-affairs`, `/admin/study-resources`, `/admin/videos`, `/admin/updates`, `/admin/questions`, `/admin/quizzes`).
2. Switch to the **Archived / Trash** tab.
3. Click **Restore** (restores as `draft` and automatically resolves any slug collision with `-restored-<n>`).
4. Review and re-publish when ready.

### B. PDF Replacement Failure or Regretted Update
1. Open `/admin/study-resources/[id]/edit`.
2. In the **Version History** sidebar, click **Load**.
3. Click **Restore** on the desired previous version (`v1`, `v2`, etc.) — updates the active `Resource` transactionally without deleting newer versions.

### C. Supabase Storage Object Loss or Corruption
1. Open `/admin/backups` (or query `backup_manifests` in PostgreSQL).
2. Locate the latest `backed_up` manifest for the affected `sourceStoragePath`.
3. Click **Restore** (or call `POST /api/v1/backups/manifests/:id/restore`).
4. The API downloads the object from Cloudflare R2, verifies its SHA-256 against `sha256Checksum`, blocks accidental overwrite of a different existing file unless `overwriteNewer=true` is confirmed, uploads to `study-resources`, and re-verifies SHA-256 post-upload.

### D. Backup Provider Outage
- Active student downloads from Supabase Storage (`study-resources`) and `ResourceVersion` history are **unaffected** by a Cloudflare R2 outage.
- Backup jobs retry transient errors (3 attempts with exponential backoff) and report `partial`/`failed` status to Sentry. Re-run `POST /api/v1/backups/run` once the provider recovers.

### D2. Automated PostgreSQL `pg_dump` Strategy (Supabase Free Plan)
Supabase Free tier does not provide automated daily snapshots or PITR. Until upgraded to Supabase Pro, automated database backups require an external scheduled runner (e.g., Render Cron Job or GitHub Actions schedule) with encrypted object storage:
1. **Dump Command (no credentials logged):**
   - Use `DIRECT_URL` (never `DATABASE_URL` transaction pooler if applicable; never echo or log the URL):
     `pg_dump "$DIRECT_URL" --format=custom --no-owner --no-privileges --file=kardashev.dump`
2. **Client-Side Encryption & Upload:**
   - Encrypt the dump before upload (e.g., `age -r "$BACKUP_AGE_PUBLIC_KEY" -o kardashev.dump.age kardashev.dump` or OpenSSL AES-256-GCM) and upload to a dedicated R2 prefix (`db-backups/YYYY-MM-DD/kardashev.dump.age`).
   - Delete local `.dump` and `.dump.age` files immediately after upload.
3. **Retention & Rotation:**
   - Keep daily backups for `30` days (matching `BACKUP_RETENTION_DAYS`) and monthly snapshots for `6` months via R2 lifecycle rules.
4. **Safety & External Prerequisites:**
   - **Never** run `pg_restore` against production `DATABASE_URL` or `DIRECT_URL`. Always restore into an isolated staging/scratch database first (`pg_restore --clean --if-exists --no-owner --dbname="$STAGING_TEST_DB_URL"`).
   - **Operational Status:** **NOT OPERATIONAL** until Cloudflare R2 credentials (`BACKUP_*`), encryption keypair (`BACKUP_AGE_*`), and a scheduled cron runner are provisioned and a staging restore drill is completed.

### E. PostgreSQL Database Recovery (Staging-First)
1. **Never** blindly restore an older snapshot over live production.
2. Restore the Supabase automated backup / PITR snapshot (or encrypted `pg_dump`) into a **staging/temporary database** first.
3. Verify schema & migration integrity:
   - `npx prisma migrate status`
   - Verify RLS is enabled on all `public` tables (`SELECT tablename, rowsecurity FROM pg_tables WHERE schemaname = 'public';`).
4. For partial data loss, export missing rows from staging and insert with `INSERT ... ON CONFLICT DO NOTHING` so newer production records are preserved.
5. For full database replacement, update `DATABASE_URL` in Render, run `npx prisma migrate deploy`, and verify `GET /api/v1/health` returns `200`.

---

## 5. Environment & Secret Recovery Checklist

Store all production values in a team password manager (never in Git, logs, or backup manifests). Use `apps/api/.env.example` and `apps/web/.env.example` as templates:

- **Database:** `DATABASE_URL` (Supabase Session Pooler port `5432`, `?sslmode=require&connection_limit=5&pool_timeout=15`)
- **Supabase Auth & Storage:** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_STORAGE_BUCKET=study-resources`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- **Cloudflare R2 Backup:** `BACKUP_PROVIDER=cloudflare_r2`, `BACKUP_BUCKET`, `BACKUP_ENDPOINT`, `BACKUP_REGION=auto`, `BACKUP_ACCESS_KEY_ID`, `BACKUP_SECRET_ACCESS_KEY`, `BACKUP_RETENTION_DAYS=30`, `BACKUP_CRON_SECRET`
- **Observability:** `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ENVIRONMENT=production`
- **Integrations:** `YOUTUBE_API_KEY` (if enabled), `CORS_ORIGINS`, `NEXT_PUBLIC_API_URL`

---

## 6. Operational Responsibilities & Incident Checklist

- **Owner:** Technical Admin (`technical_admin` role).
- **Daily:** Check Sentry alerts and `/admin/backups` latest job status.
- **Monthly:** Perform a non-destructive restore drill on a scratch database and test restoring one PDF manifest.
- **Permanent Deletion Policy:** Content must be archived (`deletedAt != null`) before permanent deletion. Historical `QuizAttempt` / `QuizAnswer` records and referenced `Question` records are protected from permanent deletion.
