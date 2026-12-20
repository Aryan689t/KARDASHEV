"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { TiptapEditor } from "@/components/admin/tiptap-editor";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  createAdminArticle,
  createAdminArticleCategory,
  deleteAdminArticle,
  listAdminArticleCategories,
  publishAdminArticle,
  unpublishAdminArticle,
  updateAdminArticle,
} from "@/services/articles.service";
import type {
  AdminArticleDto,
  ArticleCategoryDto,
  TiptapDocument,
} from "@/types/articles";

interface ArticleEditorFormProps {
  mode: "create" | "edit";
  initialArticle?: AdminArticleDto;
}

const DEFAULT_DOC: TiptapDocument = {
  type: "doc",
  content: [{ type: "paragraph", content: [] }],
};

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function ArticleEditorForm({
  mode,
  initialArticle,
}: ArticleEditorFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialArticle?.title ?? "");
  const [slug, setSlug] = useState(initialArticle?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(initialArticle));
  const [excerpt, setExcerpt] = useState(initialArticle?.excerpt ?? "");
  const [featuredImageUrl, setFeaturedImageUrl] = useState(
    initialArticle?.featuredImageUrl ?? ""
  );
  const [content, setContent] = useState<TiptapDocument>(
    initialArticle?.content ?? DEFAULT_DOC
  );
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    initialArticle?.categories.map((c) => c.category.id) ?? []
  );
  const [categories, setCategories] = useState<ArticleCategoryDto[]>([]);
  const [status, setStatus] = useState(initialArticle?.status ?? "draft");

  const [newCategoryName, setNewCategoryName] = useState("");
  const [addingCategory, setAddingCategory] = useState(false);

  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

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

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const token = await getAccessToken();
        const data = await listAdminArticleCategories(token);
        if (active) setCategories(data);
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Failed to load categories."
          );
        }
      }
    }
    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  function handleTitleChange(nextTitle: string) {
    setTitle(nextTitle);
    if (!slugEdited) {
      setSlug(slugify(nextTitle));
    }
  }

  function toggleCategory(categoryId: string) {
    setSelectedCategoryIds((prev) =>
      prev.includes(categoryId)
        ? prev.filter((id) => id !== categoryId)
        : [...prev, categoryId]
    );
  }

  async function handleAddCategory() {
    const trimmed = newCategoryName.trim();
    if (trimmed.length < 2) return;
    setAddingCategory(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const created = await createAdminArticleCategory(token, {
        name: trimmed,
        slug: slugify(trimmed),
      });
      setCategories((prev) => [...prev, created]);
      setSelectedCategoryIds((prev) => [...prev, created.id]);
      setNewCategoryName("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create category."
      );
    } finally {
      setAddingCategory(false);
    }
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setFeedback(null);
    setSaving(true);

    try {
      const token = await getAccessToken();
      const payload = {
        title: title.trim(),
        slug: slug.trim(),
        excerpt: excerpt.trim() ? excerpt.trim() : null,
        content,
        featuredImageUrl: featuredImageUrl.trim()
          ? featuredImageUrl.trim()
          : null,
        categoryIds: selectedCategoryIds,
      };

      if (mode === "create") {
        const created = await createAdminArticle(token, payload);
        router.push(`/admin/current-affairs/${created.id}/edit`);
        router.refresh();
        return;
      }

      if (initialArticle) {
        const updated = await updateAdminArticle(
          token,
          initialArticle.id,
          payload
        );
        setStatus(updated.status);
        setFeedback("Changes saved.");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save article.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishToggle() {
    if (!initialArticle) return;
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      const token = await getAccessToken();
      const updated =
        status === "published"
          ? await unpublishAdminArticle(token, initialArticle.id)
          : await publishAdminArticle(token, initialArticle.id);
      setStatus(updated.status);
      setFeedback(
        updated.status === "published"
          ? "Article published and live on the public website."
          : "Article unpublished and moved to draft."
      );
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update publish status."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!initialArticle) return;
    const confirmed = window.confirm(
      `Delete "${initialArticle.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setError(null);
    setSaving(true);
    try {
      const token = await getAccessToken();
      await deleteAdminArticle(token, initialArticle.id);
      router.push("/admin/current-affairs");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete article."
      );
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-kardashev-black/10 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/current-affairs"
            className="inline-flex items-center gap-1.5 text-sm text-[#595959] hover:text-kardashev-black"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Articles</span>
          </Link>
          <span className="border border-kardashev-black/20 bg-kardashev-offwhite px-2.5 py-0.5 text-xs font-medium uppercase tracking-wider text-kardashev-black">
            {status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={saving}>
            {saving
              ? "Saving..."
              : mode === "create"
                ? "Save Draft"
                : "Save Changes"}
          </Button>

          {mode === "edit" && initialArticle && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={saving}
                onClick={handlePublishToggle}
              >
                {status === "published" ? "Unpublish" : "Publish"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={saving}
                onClick={handleDelete}
                className="text-red-700 hover:bg-red-50 hover:text-red-800"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Delete</span>
              </Button>
            </>
          )}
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

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div>
            <label
              htmlFor="article-title"
              className="block text-sm font-medium text-kardashev-black"
            >
              Title *
            </label>
            <input
              id="article-title"
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Enter article title"
              className="mt-1.5 h-11 w-full border border-kardashev-black/20 bg-kardashev-white px-3.5 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="article-slug"
              className="block text-sm font-medium text-kardashev-black"
            >
              Slug *
            </label>
            <input
              id="article-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="article-url-slug"
              className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3.5 font-mono text-xs text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="article-excerpt"
              className="block text-sm font-medium text-kardashev-black"
            >
              Short Excerpt (also used as SEO meta description)
            </label>
            <textarea
              id="article-excerpt"
              rows={3}
              value={excerpt}
              onChange={(e) => setExcerpt(e.target.value)}
              placeholder="Concise summary for article cards and search results..."
              className="mt-1.5 w-full border border-kardashev-black/20 bg-kardashev-white p-3.5 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <div>
            <p className="mb-1.5 block text-sm font-medium text-kardashev-black">
              Main Content *
            </p>
            <TiptapEditor initialContent={content} onChange={setContent} />
          </div>
        </div>

        <aside className="space-y-6 lg:col-span-4">
          <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-5">
            <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-kardashev-black">
              Categories
            </h2>
            <p className="mt-1 text-xs text-[#595959]">
              At least one category is required before publishing.
            </p>

            <div className="mt-4 space-y-2">
              {categories.length === 0 ? (
                <p className="text-xs text-[#595959]">
                  No article categories yet. Add one below.
                </p>
              ) : (
                categories.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex cursor-pointer items-center gap-2.5 text-sm text-kardashev-black"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCategoryIds.includes(cat.id)}
                      onChange={() => toggleCategory(cat.id)}
                      className="h-4 w-4 accent-kardashev-black"
                    />
                    <span>{cat.name}</span>
                    {!cat.isActive && (
                      <span className="text-xs text-[#595959]">(inactive)</span>
                    )}
                  </label>
                ))
              )}
            </div>

            <div className="mt-4 flex gap-2 border-t border-kardashev-black/10 pt-4">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="New category name"
                aria-label="New category name"
                className="h-9 flex-1 border border-kardashev-black/20 bg-kardashev-white px-2.5 text-xs text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={addingCategory || newCategoryName.trim().length < 2}
                onClick={handleAddCategory}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </Button>
            </div>
          </div>

          <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-5">
            <label
              htmlFor="featured-image-url"
              className="block font-display text-sm font-semibold uppercase tracking-wider text-kardashev-black"
            >
              Featured Image URL
            </label>
            <input
              id="featured-image-url"
              type="url"
              value={featuredImageUrl}
              onChange={(e) => setFeaturedImageUrl(e.target.value)}
              placeholder="https://..."
              className="mt-3 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-xs text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>
        </aside>
      </div>
    </form>
  );
}
