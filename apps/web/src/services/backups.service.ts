import { getApiUrl } from "@/services/api-client";
import type { PaginationMeta } from "@/types/articles";

export interface BackupJobDto {
  id: string;
  triggerType: string;
  provider: string;
  status: "running" | "completed" | "partial" | "failed";
  totalObjects: number;
  backedUpCount: number;
  unchangedCount: number;
  missingCount: number;
  failedCount: number;
  durationMs: number | null;
  errorSummary: string | null;
  startedAt: string;
  completedAt: string | null;
}

export interface BackupStatusSummaryDto {
  configured: boolean;
  provider: string;
  retentionDays: number;
  latestJob: BackupJobDto | null;
  totalManifests: number;
  protectedCount: number;
}

export interface BackupManifestDto {
  id: string;
  jobId: string;
  resourceId: string | null;
  sourceStoragePath: string;
  backupObjectKey: string;
  fileSize: number;
  mimeType: string;
  sha256Checksum: string;
  status: "backed_up" | "unchanged" | "missing_source" | "failed" | "deleted_source";
  retentionDays: number;
  retainUntil: string;
  isProtected: boolean;
  restoredAt: string | null;
  createdAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code?: string; message?: string };
}

async function parseJson<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success || json.data === undefined) {
    throw new Error(
      json.error?.message ?? `Request failed with status ${res.status}`
    );
  }
  return json.data;
}

export async function getBackupStatus(
  accessToken: string
): Promise<BackupStatusSummaryDto> {
  const res = await fetch(getApiUrl("/backups/status"), {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  return parseJson<BackupStatusSummaryDto>(res);
}

export async function listBackupManifests(
  accessToken: string,
  params: { page?: number; limit?: number; q?: string }
): Promise<{ items: BackupManifestDto[]; pagination: PaginationMeta }> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.q) sp.set("q", params.q);
  const qs = sp.toString();

  const res = await fetch(
    getApiUrl(qs ? `/backups/manifests?${qs}` : "/backups/manifests"),
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    }
  );
  return parseJson<{ items: BackupManifestDto[]; pagination: PaginationMeta }>(
    res
  );
}

export async function runManualBackup(
  accessToken: string
): Promise<BackupJobDto> {
  const res = await fetch(getApiUrl("/backups/run"), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
  });
  return parseJson<BackupJobDto>(res);
}

export async function restoreBackupManifest(
  accessToken: string,
  manifestId: string,
  overwriteNewer = false
): Promise<BackupManifestDto> {
  const res = await fetch(
    getApiUrl(`/backups/manifests/${encodeURIComponent(manifestId)}/restore`),
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ overwriteNewer }),
    }
  );
  return parseJson<BackupManifestDto>(res);
}
