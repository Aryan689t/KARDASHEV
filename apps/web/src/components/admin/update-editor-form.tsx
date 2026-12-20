"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  createAdminUpdate,
  createAdminUpdateCategory,
  deleteAdminUpdate,
  listAdminUpdateCategories,
  publishAdminUpdate,
  unpublishAdminUpdate,
  updateAdminUpdate,
} from "@/services/updates.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type { AdminUpdateDto } from "@/types/updates";

interface UpdateEditorFormProps {
  mode: "create" | "edit";
  initialUpdate?: AdminUpdateDto;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function toDateInputValue(isoString: string | null | undefined): string {
  if (!isoString) return "";
  return isoString.slice(0, 10);
}

function isSafeHttpUrl(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function UpdateEditorForm({
  mode,
  initialUpdate,
}: UpdateEditorFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialUpdate?.title ?? "");
  const [slug, setSlug] = useState(initialUpdate?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [organization, setOrganization] = useState(
    initialUpdate?.organization ?? ""
  );
  const [notificationDate, setNotificationDate] = useState(
    toDateInputValue(initialUpdate?.notificationDate)
  );
  const [deadline, setDeadline] = useState(
    toDateInputValue(initialUpdate?.deadline)
  );
  const [officialUrl, setOfficialUrl] = useState(
    initialUpdate?.officialUrl ?? ""
  );
  const [description, setDescription] = useState(
    initialUpdate?.description ?? ""
  );
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    initialUpdate?.categories.map((c) => c.category.id) ?? []
  );

  const [categories, setCategories] = useState<ArticleCategoryDto[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  const [saving, setSaving] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [deleting, setDeleting] = useState(false);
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

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      try {
        const token = await getAccessToken();
        const cats = await listAdminUpdateCategories(token);
        if (active) {
          setCategories(cats);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load update categories."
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
    if (!slugTouched) {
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

  async function handleCreateCategory() {
    const trimmed = newCategoryName.trim();
    if (!trimmed) return;
    const catSlug = slugify(trimmed);
    if (!catSlug) {
      setError("Category name must contain letters or numbers.");
      return;
    }

    setCreatingCategory(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const created = await createAdminUpdateCategory(token, {
        name: trimmed,
        slug: catSlug,
      });
      setCategories((prev) => [...prev, created]);
      setSelectedCategoryIds((prev) => [...prev, created.id]);
      setNewCategoryName("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create category."
      );
    } finally {
      setCreatingCategory(false);
    }
  }

  function buildValidatedPayload() {
    const trimmedTitle = title.trim();
    const trimmedSlug = slug.trim();
    const trimmedUrl = officialUrl.trim();

    if (!trimmedTitle) {
      throw new Error("Update title is required.");
    }
    if (!trimmedSlug) {
      throw new Error("URL slug is required.");
    }
    if (trimmedUrl && !isSafeHttpUrl(trimmedUrl)) {
      throw new Error("Official URL must start with http:// or https://.");
    }

    return {
      title: trimmedTitle,
      slug: trimmedSlug,
      organization: organization.trim() || null,
      officialUrl: trimmedUrl || null,
      notificationDate: notificationDate.trim() || null,
      deadline: deadline.trim() || null,
      description: description.trim() || null,
      categoryIds: selectedCategoryIds,
    };
  }

  async function handleSave(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    setFeedback(null);

    try {
      const payload = buildValidatedPayload();
      const token = await getAccessToken();

      if (mode === "create") {
        const created = await createAdminUpdate(token, payload);
        router.push(`/admin/updates/${created.id}/edit`);
        router.refresh();
        return;
      }

      if (initialUpdate) {
        await updateAdminUpdate(token, initialUpdate.id, payload);
        setFeedback("Exam update saved.");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save exam update."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishToggle() {
    if (!initialUpdate) return;
    setPublishing(true);
    setError(null);
    setFeedback(null);

    try {
      const token = await getAccessToken();
      if (initialUpdate.status === "published") {
        await unpublishAdminUpdate(token, initialUpdate.id);
        setFeedback("Exam update unpublished and reverted to draft.");
      } else {
        const payload = buildValidatedPayload();
        await updateAdminUpdate(token, initialUpdate.id, payload);
        await publishAdminUpdate(token, initialUpdate.id);
        setFeedback("Exam update published.");
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to change update status."
      );
    } finally {
      setPublishing(false);
    }
  }

  async function handleDelete() {
    if (!initialUpdate) return;
    const confirmed = window.confirm(
      `Delete "${initialUpdate.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeleting(true);
    setError(null);
    try {
      const token = await getAccessToken();
      await deleteAdminUpdate(token, initialUpdate.id);
      router.push("/admin/updates");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete exam update."
      );
      setDeleting(false);
    }
  }

  const isPublished = initialUpdate?.status === "published";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-kardashev-black/10 pb-4">
        <Link
          href="/admin/updates"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#595959] hover:text-kardashev-black"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Exam Updates</span>
        </Link>

        {mode === "edit" && initialUpdate && (
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={
                isPublished
                  ? "bg-kardashev-black px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-kardashev-white"
                  : "border border-kardashev-black/20 px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-[#595959]"
              }
            >
              {initialUpdate.status}
            </span>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={publishing || saving}
              onClick={() => void handlePublishToggle()}
            >
              {isPublished ? "Unpublish" : "Publish"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={deleting || saving}
              onClick={() => void handleDelete()}
              className="text-red-700 hover:bg-red-50 hover:text-red-800"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>Delete</span>
            </Button>
          </div>
        )}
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

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-5 lg:col-span-2">
          <div>
            <label
              htmlFor="update-title"
              className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
            >
              Update Title *
            </label>
            <input
              id="update-title"
              type="text"
              required
              maxLength={255}
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g., UPSC Civil Services Preliminary Examination 2027 Notification"
              className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="update-slug"
              className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
            >
              URL Slug *
            </label>
            <input
              id="update-slug"
              type="text"
              required
              maxLength={280}
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="upsc-cse-prelims-2027-notification"
              className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 font-mono text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="update-organization"
                className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
              >
                Commission / Organization
              </label>
              <input
                id="update-organization"
                type="text"
                maxLength={150}
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                placeholder="e.g., UPSC / UPPSC / BPSC"
                className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="update-official-url"
                className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
              >
                Official Notification / Application URL
              </label>
              <input
                id="update-official-url"
                type="url"
                value={officialUrl}
                onChange={(e) => setOfficialUrl(e.target.value)}
                placeholder="https://upsc.gov.in/..."
                className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="update-notification-date"
                className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
              >
                Notification Date
              </label>
              <input
                id="update-notification-date"
                type="date"
                value={notificationDate}
                onChange={(e) => setNotificationDate(e.target.value)}
                className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="update-deadline"
                className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
              >
                Application Deadline
              </label>
              <input
                id="update-deadline"
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
              <p className="mt-1 text-xs text-[#595959]">
                Used to compute expired status automatically.
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="update-description"
              className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
            >
              Overview, Eligibility &amp; Notes
            </label>
            <textarea
              id="update-description"
              rows={8}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize verified commission notice details, eligibility highlights, and important dates..."
              className="mt-1.5 w-full border border-kardashev-black/20 bg-kardashev-white p-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>
        </div>

        <aside className="space-y-6 border border-kardashev-black/15 bg-kardashev-offwhite p-5">
          <div>
            <h2 className="font-display text-base font-semibold text-kardashev-black">
              Update Categories
            </h2>
            <p className="mt-1 text-xs text-[#595959]">
              At least one update category is required before publishing.
            </p>

            <div className="mt-4 space-y-2">
              {categories.length === 0 ? (
                <p className="text-xs text-[#595959]">
                  No update categories yet. Add one below.
                </p>
              ) : (
                categories.map((cat) => (
                  <label
                    key={cat.id}
                    className="flex cursor-pointer items-center gap-2 text-sm text-kardashev-black"
                  >
                    <input
                      type="checkbox"
                      checked={selectedCategoryIds.includes(cat.id)}
                      onChange={() => toggleCategory(cat.id)}
                      className="h-4 w-4 accent-kardashev-black"
                    />
                    <span>{cat.name}</span>
                  </label>
                ))
              )}
            </div>

            <div className="mt-4 flex gap-2 border-t border-kardashev-black/10 pt-4">
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="New category..."
                aria-label="New update category name"
                className="h-9 flex-1 border border-kardashev-black/20 bg-kardashev-white px-2.5 text-xs text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={creatingCategory || !newCategoryName.trim()}
                onClick={() => void handleCreateCategory()}
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Add</span>
              </Button>
            </div>
          </div>

          <div className="border-t border-kardashev-black/10 pt-4">
            <Button
              type="submit"
              className="w-full"
              disabled={saving || publishing}
            >
              {saving
                ? "Saving..."
                : mode === "create"
                  ? "Save Draft"
                  : "Save Changes"}
            </Button>
          </div>
        </aside>
      </div>
    </form>
  );
}
