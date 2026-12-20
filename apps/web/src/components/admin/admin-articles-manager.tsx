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
  deleteAdminArticle,
  listAdminArticleCategories,
  listAdminArticles,
  publishAdminArticle,
  unpublishAdminArticle,
} from "@/services/articles.service";
import type {
  AdminArticleDto,
  ArticleCategoryDto,
  PaginationMeta,
  PublishStatus,
} from "@/types/articles";

export function AdminArticlesManager() {
  const [articles, setArticles] = useState<AdminArticleDto[]>([]);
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

  const fetchArticles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const [articleRes, categoryRes] = await Promise.all([
        listAdminArticles(token, {
          page,
          limit: 10,
          status: statusFilter || undefined,
          categoryId: categoryFilter || undefined,
          q: searchQuery || undefined,
          deletedView,
        }),
        listAdminArticleCategories(token),
      ]);
      setArticles(articleRes.items);
      setPagination(articleRes.pagination);
      setCategories(categoryRes);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load articles."
      );
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, categoryFilter, searchQuery, deletedView]);

  useEffect(() => {
    void fetchArticles();
  }, [fetchArticles]);

  async function handlePublishToggle(article: AdminArticleDto) {
    setBusyId(article.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const updated =
        article.status === "published"
          ? await unpublishAdminArticle(token, article.id)
          : await publishAdminArticle(token, article.id);
      setFeedback(
        updated.status === "published"
          ? `"${updated.title}" published.`
          : `"${updated.title}" unpublished.`
      );
      await fetchArticles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to change article status."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(article: AdminArticleDto) {
    const confirmed = window.confirm(
      `Move "${article.title}" to Archive / Trash? You can restore it later.`
    );
    if (!confirmed) return;

    setBusyId(article.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      await deleteAdminArticle(token, article.id);
      setFeedback(`"${article.title}" moved to archive.`);
      await fetchArticles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to archive article."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handleRestore(article: AdminArticleDto) {
    setBusyId(article.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const restored = await restoreCmsItem<AdminArticleDto>(
        "/articles",
        token,
        article.id
      );
      setFeedback(`"${restored.title}" restored as draft.`);
      await fetchArticles();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to restore article."
      );
    } finally {
      setBusyId(null);
    }
  }

  async function handlePermanentDelete(article: AdminArticleDto) {
    const confirmed = window.confirm(
      `Permanently delete "${article.title}"? This CANNOT be undone.`
    );
    if (!confirmed) return;

    setBusyId(article.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      await permanentDeleteCmsItem("/articles", token, article.id);
      setFeedback(`"${article.title}" permanently deleted.`);
      await fetchArticles();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Failed to permanently delete article."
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
            Current Affairs Articles
          </h1>
          <p className="mt-1 text-sm text-[#595959]">
            Create, edit, publish, and manage current affairs articles.
          </p>
        </div>

        <Link
          href="/admin/current-affairs/new"
          className={buttonVariants({ size: "default" })}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>New Article</span>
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
              placeholder="Search by title..."
              aria-label="Search articles by title"
              className="h-10 w-64 border border-kardashev-black/20 bg-kardashev-white pl-9 pr-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>
          <Button type="submit" variant="outline" size="default">
            Search
          </Button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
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
          Loading articles...
        </div>
      ) : articles.length === 0 ? (
        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-10 text-center">
          <p className="font-display text-base font-semibold text-kardashev-black">
            No articles found
          </p>
          <p className="mt-1 text-sm text-[#595959]">
            Create your first Current Affairs article or adjust your filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-kardashev-black/15 bg-kardashev-white">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-kardashev-black/15 bg-kardashev-offwhite text-xs uppercase tracking-wider text-[#595959]">
              <tr>
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="px-4 py-3 font-medium">Categories</th>
                <th className="px-4 py-3 font-medium">Author</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Updated</th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-kardashev-black/10">
              {articles.map((article) => {
                const isBusy = busyId === article.id;
                return (
                  <tr key={article.id}>
                    <td className="px-4 py-3.5 font-medium text-kardashev-black">
                      <Link
                        href={`/admin/current-affairs/${article.id}/edit`}
                        className="hover:underline"
                      >
                        {article.title}
                      </Link>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#595959]">
                      {article.categories.length > 0
                        ? article.categories
                            .map((c) => c.category.name)
                            .join(", ")
                        : "Uncategorized"}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#595959]">
                      {article.author.fullName}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="border border-kardashev-black/20 bg-kardashev-offwhite px-2 py-0.5 text-xs font-medium uppercase tracking-wider text-kardashev-black">
                        {article.status}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#595959]">
                      {new Date(article.updatedAt).toLocaleDateString("en-IN", {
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
                              onClick={() => handleRestore(article)}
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
                              onClick={() => handlePermanentDelete(article)}
                              aria-label={`Permanently delete ${article.title}`}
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
                              href={`/admin/current-affairs/${article.id}/edit`}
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
                              onClick={() => handlePublishToggle(article)}
                            >
                              {article.status === "published"
                                ? "Unpublish"
                                : "Publish"}
                            </Button>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={isBusy}
                              onClick={() => handleDelete(article)}
                              aria-label={`Archive ${article.title}`}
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
