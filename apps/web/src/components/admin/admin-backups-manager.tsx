"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw, RotateCcw, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  getBackupStatus,
  listBackupManifests,
  restoreBackupManifest,
  runManualBackup,
  type BackupManifestDto,
  type BackupStatusSummaryDto,
} from "@/services/backups.service";
import type { PaginationMeta } from "@/types/articles";

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function AdminBackupsManager() {
  const [status, setStatus] = useState<BackupStatusSummaryDto | null>(null);
  const [manifests, setManifests] = useState<BackupManifestDto[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 15,
    total: 0,
    totalPages: 1,
  });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  async function getAccessToken(): Promise<string> {
    const supabase = createSupabaseBrowserClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session?.access_token) {
      throw new Error("Your session has expired. Please sign in again.");
    }
    return session.access_token;
  }

  const loadBackups = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const [statusData, manifestData] = await Promise.all([
        getBackupStatus(token),
        listBackupManifests(token, { page, limit: 15 }),
      ]);
      setStatus(statusData);
      setManifests(manifestData.items);
      setPagination(manifestData.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load backup status."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    void loadBackups();
  }, [loadBackups]);

  async function handleRunBackup() {
    setRunning(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const job = await runManualBackup(token);
      setFeedback(
        `Backup job ${job.id} finished with status "${job.status}" (${job.backedUpCount} backed up, ${job.unchangedCount} unchanged, ${job.failedCount} failed).`
      );
      await loadBackups();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to run backup job."
      );
    } finally {
      setRunning(false);
    }
  }

  async function handleRestore(manifest: BackupManifestDto) {
    const confirmed = window.confirm(
      `Restore PDF from backup (${manifest.sourceStoragePath})? Integrity will be verified via SHA-256 before writing.`
    );
    if (!confirmed) return;

    setRestoringId(manifest.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      try {
        await restoreBackupManifest(token, manifest.id, false);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "";
        if (msg.includes("already exists") || msg.includes("overwriteNewer")) {
          const forceConfirm = window.confirm(
            `A different file currently exists at ${manifest.sourceStoragePath}. Confirm overwriting it with this backup?`
          );
          if (!forceConfirm) {
            setRestoringId(null);
            return;
          }
          await restoreBackupManifest(token, manifest.id, true);
        } else {
          throw err;
        }
      }
      setFeedback(`Restored ${manifest.sourceStoragePath} successfully.`);
      await loadBackups();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to restore backup."
      );
    } finally {
      setRestoringId(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-kardashev-black/10 pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
            PDF Backups &amp; Recovery
          </h1>
          <p className="mt-1 text-sm text-[#595959]">
            Independent object-storage backup status, SHA-256 manifests, and
            point-in-time PDF restoration.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => void handleRunBackup()}
          disabled={running || !status?.configured}
        >
          <RefreshCw
            className={`h-4 w-4 ${running ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>{running ? "Running Backup..." : "Run Backup Now"}</span>
        </Button>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-red-700 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="border border-kardashev-black/20 bg-kardashev-offwhite p-4 text-sm text-kardashev-black"
        >
          {feedback}
        </div>
      )}

      {status && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#595959]">
              Backup Provider
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-kardashev-black">
              {status.configured ? status.provider : "Not Configured"}
            </p>
          </div>
          <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#595959]">
              Retention Policy
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-kardashev-black">
              {status.retentionDays} days
            </p>
          </div>
          <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#595959]">
              Latest Job Status
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-kardashev-black">
              {status.latestJob ? status.latestJob.status : "No jobs yet"}
            </p>
          </div>
          <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-4">
            <p className="text-xs font-medium uppercase tracking-wider text-[#595959]">
              Protected Copies
            </p>
            <p className="mt-1 font-display text-lg font-semibold text-kardashev-black">
              {status.protectedCount} / {status.totalManifests}
            </p>
          </div>
        </div>
      )}

      <div className="border border-kardashev-black/15 bg-kardashev-white">
        {loading ? (
          <div className="p-8 text-center text-sm text-[#595959]">
            Loading backup manifests...
          </div>
        ) : manifests.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#595959]">
            No backup manifests recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-kardashev-black/10 bg-kardashev-offwhite text-xs uppercase tracking-wider text-[#595959]">
                  <th className="px-4 py-3 font-medium">Source Path</th>
                  <th className="px-4 py-3 font-medium">SHA-256</th>
                  <th className="px-4 py-3 font-medium">Size</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Retain Until</th>
                  <th className="px-4 py-3 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-kardashev-black/10">
                {manifests.map((item) => (
                  <tr key={item.id} className="hover:bg-kardashev-offwhite/60">
                    <td className="px-4 py-3 font-mono text-xs text-kardashev-black">
                      <div className="flex items-center gap-2">
                        <span>{item.sourceStoragePath}</span>
                        {item.isProtected && (
                          <span
                            title="Protected historical copy"
                            className="inline-flex items-center gap-1 border border-kardashev-black/20 px-1.5 py-0.5 text-[10px] uppercase"
                          >
                            <ShieldCheck className="h-3 w-3" />
                            Protected
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-[#595959]">
                      {item.sha256Checksum.slice(0, 12)}...
                    </td>
                    <td className="px-4 py-3 text-xs text-[#595959]">
                      {formatBytes(item.fileSize)}
                    </td>
                    <td className="px-4 py-3 text-xs uppercase text-kardashev-black">
                      {item.status}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#595959]">
                      {new Date(item.retainUntil).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {item.backupObjectKey && (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={
                            restoringId === item.id || !status?.configured
                          }
                          onClick={() => void handleRestore(item)}
                        >
                          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Restore</span>
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-[#595959]">
          <span>
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
