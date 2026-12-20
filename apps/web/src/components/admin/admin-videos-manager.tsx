"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, RefreshCw, RotateCcw, Search, Trash2, X } from "lucide-react";
import { AdminArchiveTabs } from "@/components/admin/admin-archive-tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  permanentDeleteCmsItem,
  restoreCmsItem,
  type DeletedViewMode,
} from "@/services/archival.service";
import {
  deleteAdminVideo,
  listAdminVideoCategories,
  listAdminVideos,
  publishAdminVideo,
  syncAdminYouTubeVideos,
  unpublishAdminVideo,
} from "@/services/videos.service";
import type {
  ArticleCategoryDto,
  PaginationMeta,
  PublishStatus,
} from "@/types/articles";
import type { AdminVideoDto, YouTubeSyncResultDto } from "@/types/videos";

export function AdminVideosManager() {
  const [videos, setVideos] = useState<AdminVideoDto[]>([]);
  const [categories, setCategories] = useState<ArticleCategoryDto[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });

  const [statusFilter, setStatusFilter] = useState<PublishStatus | "">("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [deletedView, setDeletedView] = useState<DeletedViewMode>("active");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [syncResult, setSyncResult] = useState<YouTubeSyncResultDto | null>(
    null
  );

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

  const fetchVideos = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const [videoRes, categoryRes] = await Promise.all([
        listAdminVideos(token, {
          page,
          limit: 10,
          status: statusFilter || undefined,
          categoryId: categoryFilter || undefined,
          q: searchQuery || undefined,
          deletedView,
        }),
        listAdminVideoCategories(token),
      ]);
      setVideos(videoRes.items);
      setPagination(videoRes.pagination);
      setCategories(categoryRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load videos.");
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter, searchQuery, deletedView]);

  useEffect(() => {
    void fetchVideos();
  }, [fetchVideos]);

  async function handlePublishToggle(video: AdminVideoDto) {
    setBusyId(video.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const updated =
        video.status === "published"
          ? await unpublishAdminVideo(token, video.id)
          : await publishAdminVideo(token, video.id);
      setFeedback(
        updated.status === "published"
          ? `"${updated.title}" published.`
          : `"${updated.title}" unpublished.`
      );
      await fetchVideos();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to change video status."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(video: AdminVideoDto) {
    const confirmed = window.confirm(
      `Move "${video.title}" to Archive / Trash? You can restore it later.`
    );
    if (!confirmed) return;

    setBusyId(video.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      await deleteAdminVideo(token, video.id);
      setFeedback(`"${video.title}" moved to archive.`);
      await fetchVideos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to archive video.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRestore(video: AdminVideoDto) {
    setBusyId(video.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const restored = await restoreCmsItem<AdminVideoDto>(
        "/videos",
        token,
        video.id
      );
      setFeedback(`"${restored.title}" restored as draft.`);
      await fetchVideos();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to restore video.");
    } finally {
      setBusyId(null);
    }
  }

  async function handlePermanentDelete(video: AdminVideoDto) {
    const confirmed = window.confirm(
      `Permanently delete "${video.title}"? This CANNOT be undone.`
    );
    if (!confirmed) return;

    setBusyId(video.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      await permanentDeleteCmsItem("/videos", token, video.id);
      setFeedback(`"${video.title}" permanently deleted.`);
      await fetchVideos();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to permanently delete video."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleYouTubeSync() {
    setSyncing(true);
    setError(null);
    setFeedback(null);
    setSyncResult(null);
    try {
      const token = await getAccessToken();
      const result = await syncAdminYouTubeVideos(token);
      setSyncResult(result);
      await fetchVideos();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to sync YouTube channel videos."
      );
    } finally {
      setSyncing(false);
    }
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-kardashev-black/10 pb-6 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
            Video Lectures
          </h1>
          <p className="mt-1 text-sm text-[#595959]">
            Add, edit, categorize, publish, and manage YouTube lecture embeds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={() => void handleYouTubeSync()}
            disabled={syncing || loading}
          >
            <RefreshCw
              className={syncing ? "h-4 w-4 animate-spin" : "h-4 w-4"}
              aria-hidden="true"
            />
            <span>{syncing ? "Syncing Channel..." : "Sync YouTube Channel"}</span>
          </Button>

          <Link
            href="/admin/videos/new"
            className={buttonVariants({ size: "default" })}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Video</span>
          </Link>
        </div>
      </div>

      {syncResult && (
        <div
          role="status"
          className="border border-kardashev-black/20 bg-kardashev-offwhite p-4 text-sm text-kardashev-black"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="font-semibold">
                YouTube Sync Complete ({syncResult.channelTitle} ·{" "}
                {syncResult.channelHandle})
              </p>
              <p className="text-[#595959]">
                Fetched {syncResult.totalFetched} items ·{" "}
                <strong className="text-kardashev-black">
                  {syncResult.importedCount} new drafts imported
                </strong>{" "}
                · {syncResult.skippedExistingCount} already in CMS ·{" "}
                {syncResult.skippedUnavailableCount} unavailable/private
                {syncResult.failedCount > 0
                  ? ` · ${syncResult.failedCount} failed`
                  : ""}
              </p>
              {syncResult.partialSync && (
                <p className="text-xs font-medium text-amber-800">
                  Partial sync:{" "}
                  {syncResult.truncatedReason ??
                    "Some videos could not be imported. See details below."}
                </p>
              )}
              {syncResult.errors.length > 0 && (
                <ul className="mt-2 list-disc space-y-0.5 pl-5 text-xs text-red-700">
                  {syncResult.errors.slice(0, 5).map((item) => (
                    <li key={item.youtubeVideoId}>
                      {item.title} ({item.youtubeVideoId}): {item.reason}
                    </li>
                  ))}
                  {syncResult.errors.length > 5 && (
                    <li>
                      And {syncResult.errors.length - 5} more item error(s).
                    </li>
                  )}
                </ul>
              )}
            </div>
            <button
              type="button"
              onClick={() => setSyncResult(null)}
              aria-label="Dismiss sync summary"
              className="text-[#595959] hover:text-kardashev-black"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search title or YouTube ID..."
              aria-label="Search videos by title or YouTube ID"
              className="h-10 w-64 border border-kardashev-black/20 bg-kardashev-white pl-9 pr-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>
          <Button type="submit" variant="outline" size="default">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap gap-3">
          <AdminArchiveTabs
            value={deletedView}
            onChange={(next) => {
              setPage(1);
              setDeletedView(next);
            }}
          />
          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => {
              setPage(1);
              setStatusFilter(e.target.value as PublishStatus | "");
            }}
            className="h-10 border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
          >
            <option value="">All Statuses</option>
            <option value="draft">Draft</option>
            <option value="published">Published</option>
            <option value="archived">Archived</option>
          </select>

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={(e) => {
              setPage(1);
              setCategoryFilter(e.target.value);
            }}
            className="h-10 border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
          >
            <option value="">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>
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
          className="border border-kardashev-black bg-kardashev-offwhite p-4 text-sm text-kardashev-black"
        >
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center text-sm text-[#595959]">
          Loading videos...
        </div>
      ) : videos.length === 0 ? (
        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-10 text-center">
          <p className="font-display text-base font-semibold text-kardashev-black">
            No videos found
          </p>
          <p className="mt-1 text-sm text-[#595959]">
            Add your first YouTube video lecture or adjust your filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-kardashev-black/15 bg-kardashev-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-kardashev-black/15 bg-kardashev-offwhite text-xs uppercase tracking-wider text-[#595959]">
              <tr>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Categories</th>
                <th className="px-4 py-3 font-medium">YouTube ID</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kardashev-black/10">
              {videos.map((video) => {
                const isBusy = busyId === video.id;
                return (
                  <tr key={video.id}>
                    <td className="px-4 py-3.5 font-medium text-kardashev-black">
                      <Link
                        href={`/admin/videos/${video.id}/edit`}
                        className="hover:underline"
                      >
                        {video.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#595959]">
                      {video.categories.length > 0
                        ? video.categories
                            .map((c) => c.category.name)
                            .join(", ")
                        : "Uncategorized"}
                    </td>
                    <td className="px-4 py-3.5 font-mono text-xs text-[#595959]">
                      {video.youtubeVideoId}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="border border-kardashev-black/20 bg-kardashev-offwhite px-2 py-0.5 text-xs font-medium uppercase tracking-wider text-kardashev-black">
                        {video.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#595959]">
                      {new Date(video.updatedAt).toLocaleDateString("en-IN", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        {deletedView === "archived" ? (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleRestore(video)}
                            >
                              <RotateCcw
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Restore</span>
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handlePermanentDelete(video)}
                              aria-label={`Permanently delete ${video.title}`}
                              className="text-red-700 hover:bg-red-50 hover:text-red-800"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Link
                              href={`/admin/videos/${video.id}/edit`}
                              className={buttonVariants({
                                variant: "outline",
                                size: "sm",
                              })}
                            >
                              Edit
                            </Link>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handlePublishToggle(video)}
                            >
                              {video.status === "published"
                                ? "Unpublish"
                                : "Publish"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleDelete(video)}
                              aria-label={`Archive ${video.title}`}
                              className="text-red-700 hover:bg-red-50 hover:text-red-800"
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-kardashev-black/10 pt-4 text-xs text-[#595959]">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
          >
            Previous
          </Button>
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
            total)
          </span>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={page >= pagination.totalPages}
            onClick={() =>
              setPage((p) => Math.min(pagination.totalPages, p + 1))
            }
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
