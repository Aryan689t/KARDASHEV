"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, RotateCcw, Search, Trash2 } from "lucide-react";
import { AdminArchiveTabs } from "@/components/admin/admin-archive-tabs";
import { Button, buttonVariants } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  permanentDeleteCmsItem,
  restoreCmsItem,
  type DeletedViewMode,
} from "@/services/archival.service";
import {
  deleteAdminQuiz,
  listAdminQuizCategories,
  listAdminQuizzes,
  publishAdminQuiz,
  unpublishAdminQuiz,
} from "@/services/quizzes.service";
import type {
  ArticleCategoryDto,
  PaginationMeta,
  PublishStatus,
} from "@/types/articles";
import type { AdminQuizDto } from "@/types/quizzes";

export function AdminQuizzesManager() {
  const [quizzes, setQuizzes] = useState<AdminQuizDto[]>([]);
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
  const [busyId, setBusyId] = useState<string | null>(null);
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

  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const [quizRes, categoryRes] = await Promise.all([
        listAdminQuizzes(token, {
          page,
          limit: 10,
          status: statusFilter || undefined,
          categoryId: categoryFilter || undefined,
          q: searchQuery || undefined,
          deletedView,
        }),
        listAdminQuizCategories(token),
      ]);
      setQuizzes(quizRes.items);
      setPagination(quizRes.pagination);
      setCategories(categoryRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load mock tests."
      );
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter, searchQuery, deletedView]);

  useEffect(() => {
    void fetchQuizzes();
  }, [fetchQuizzes]);

  async function handlePublishToggle(item: AdminQuizDto) {
    setBusyId(item.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const updated =
        item.status === "published"
          ? await unpublishAdminQuiz(token, item.id)
          : await publishAdminQuiz(token, item.id);
      setFeedback(
        updated.status === "published"
          ? `"${updated.title}" published.`
          : `"${updated.title}" unpublished.`
      );
      await fetchQuizzes();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to change mock test status."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(item: AdminQuizDto) {
    const confirmed = window.confirm(
      `Move "${item.title}" to Archive / Trash? Existing student attempts will be preserved and you can restore this test later.`
    );
    if (!confirmed) return;

    setBusyId(item.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      await deleteAdminQuiz(token, item.id);
      setFeedback(`"${item.title}" moved to archive.`);
      await fetchQuizzes();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to archive mock test."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleRestore(item: AdminQuizDto) {
    setBusyId(item.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const restored = await restoreCmsItem<AdminQuizDto>(
        "/quizzes",
        token,
        item.id
      );
      setFeedback(`"${restored.title}" restored as draft.`);
      await fetchQuizzes();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to restore mock test."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handlePermanentDelete(item: AdminQuizDto) {
    const confirmed = window.confirm(
      `Permanently delete "${item.title}"? This CANNOT be undone.`
    );
    if (!confirmed) return;

    setBusyId(item.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      await permanentDeleteCmsItem("/quizzes", token, item.id);
      setFeedback(`"${item.title}" permanently deleted.`);
      await fetchQuizzes();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to permanently delete mock test."
      );
    } finally {
      setBusyId(null);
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
            Timed Mock Tests
          </h1>
          <p className="mt-1 text-sm text-[#595959]">
            Assemble full-length UPSC and State PCS mock tests from published
            Question Bank items.
          </p>
        </div>

        <Link
          href="/admin/quizzes/new"
          className={buttonVariants({ size: "default" })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Mock Test</span>
        </Link>
      </div>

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
              placeholder="Search mock test title..."
              aria-label="Search mock tests by title"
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
          className="border border-red-700/30 bg-red-50 px-4 py-3 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="border border-kardashev-black/20 bg-kardashev-offwhite px-4 py-3 text-sm text-kardashev-black"
        >
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center text-sm text-[#595959]">
          Loading mock tests...
        </div>
      ) : quizzes.length === 0 ? (
        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center">
          <p className="text-sm font-medium text-kardashev-black">
            No mock tests found.
          </p>
          <p className="mt-1 text-sm text-[#595959]">
            Create your first timed mock test or adjust your active filters.
          </p>
          <Link
            href="/admin/quizzes/new"
            className={buttonVariants({ size: "sm", className: "mt-4" })}
          >
            Create Mock Test
          </Link>
        </div>
      ) : (
        <div className="overflow-x-auto border border-kardashev-black/15 bg-kardashev-white">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-kardashev-black/10 bg-kardashev-offwhite text-xs uppercase tracking-wider text-[#595959]">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Questions</th>
                <th className="px-4 py-3 font-medium">Duration</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kardashev-black/10">
              {quizzes.map((item) => {
                const isBusy = busyId === item.id;
                const categoryNames = item.categories
                  .map((c) => c.category.name)
                  .join(", ");
                return (
                  <tr key={item.id} className="hover:bg-kardashev-offwhite/60">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/quizzes/${item.id}/edit`}
                        className="font-medium text-kardashev-black hover:underline"
                      >
                        {item.title}
                      </Link>
                      <div className="mt-0.5 text-xs text-[#595959]">
                        <span className="font-mono">/{item.slug}</span>
                        {item._count.attempts > 0
                          ? ` · ${item._count.attempts} attempt(s)`
                          : ""}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-[#595959]">
                      {categoryNames || "Uncategorized"}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#595959]">
                      {item.quizQuestions.length}
                    </td>
                    <td className="px-4 py-3 text-xs text-[#595959]">
                      {item.durationMinutes ? `${item.durationMinutes} min` : "—"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={
                          item.status === "published"
                            ? "inline-block bg-kardashev-black px-2 py-0.5 text-xs font-medium text-kardashev-white"
                            : "inline-block border border-kardashev-black/20 px-2 py-0.5 text-xs font-medium text-[#595959]"
                        }
                      >
                        {item.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center justify-end gap-2">
                        {deletedView === "archived" ? (
                          <>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => void handleRestore(item)}
                            >
                              <RotateCcw
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                              <span>Restore</span>
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy || item._count.attempts > 0}
                              aria-label={`Permanently delete ${item.title}`}
                              title={
                                item._count.attempts > 0
                                  ? "Cannot permanently delete a mock test with recorded attempts"
                                  : "Permanently delete mock test"
                              }
                              onClick={() => void handlePermanentDelete(item)}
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
                              href={`/admin/quizzes/${item.id}/edit`}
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
                              onClick={() => void handlePublishToggle(item)}
                            >
                              {item.status === "published"
                                ? "Unpublish"
                                : "Publish"}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={isBusy}
                              aria-label={`Archive ${item.title}`}
                              title="Move mock test to archive (preserves recorded attempts)"
                              onClick={() => void handleDelete(item)}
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
          <span>
            Page {pagination.page} of {pagination.totalPages} ({pagination.total}{" "}
            mock tests)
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
