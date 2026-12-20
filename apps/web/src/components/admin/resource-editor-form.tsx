"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ExternalLink,
  FileText,
  History,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  createAdminResource,
  createAdminResourceCategory,
  deleteAdminResource,
  listAdminResourceCategories,
  listAdminResourceVersions,
  publishAdminResource,
  restoreAdminResourceVersion,
  unpublishAdminResource,
  updateAdminResource,
  uploadAdminResourcePdf,
} from "@/services/resources.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type {
  AdminResourceDto,
  ResourceFileType,
  ResourceVersionDto,
} from "@/types/resources";

interface ResourceEditorFormProps {
  mode: "create" | "edit";
  initialResource?: AdminResourceDto;
}

type SourceMode = "upload_pdf" | "external_link" | "external_pdf";

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function getInitialSourceMode(resource?: AdminResourceDto): SourceMode {
  if (!resource) return "upload_pdf";
  if (resource.fileType === "application/pdf") {
    return resource.filePath.startsWith("resources/")
      ? "upload_pdf"
      : "external_pdf";
  }
  return "external_link";
}

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function ResourceEditorForm({
  mode,
  initialResource,
}: ResourceEditorFormProps) {
  const router = useRouter();
  const [title, setTitle] = useState(initialResource?.title ?? "");
  const [slug, setSlug] = useState(initialResource?.slug ?? "");
  const [slugEdited, setSlugEdited] = useState(Boolean(initialResource));
  const [description, setDescription] = useState(
    initialResource?.description ?? ""
  );

  const [sourceMode, setSourceMode] = useState<SourceMode>(() =>
    getInitialSourceMode(initialResource)
  );
  const [filePath, setFilePath] = useState(initialResource?.filePath ?? "");
  const [fileName, setFileName] = useState(initialResource?.fileName ?? "");
  const [uploadedSize, setUploadedSize] = useState<number | null>(
    initialResource?.fileSize ?? null
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    initialResource?.downloadUrl ?? null
  );
  const [sha256Checksum, setSha256Checksum] = useState<string | undefined>(
    undefined
  );
  const [versions, setVersions] = useState<ResourceVersionDto[]>([]);
  const [restoringVersionId, setRestoringVersionId] = useState<string | null>(
    null
  );
  const [uploading, setUploading] = useState(false);

  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    initialResource?.categories.map((c) => c.category.id) ?? []
  );
  const [categories, setCategories] = useState<ArticleCategoryDto[]>([]);
  const [status, setStatus] = useState(initialResource?.status ?? "draft");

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
        const data = await listAdminResourceCategories(token);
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

  function handleSourceModeChange(nextMode: SourceMode) {
    setSourceMode(nextMode);
    setError(null);
    if (nextMode !== "upload_pdf") {
      setUploadedSize(null);
      setPreviewUrl(null);
      if (filePath.startsWith("resources/")) {
        setFilePath("");
      }
    } else if (
      filePath.startsWith("http://") ||
      filePath.startsWith("https://")
    ) {
      setFilePath("");
      setPreviewUrl(null);
      setUploadedSize(null);
    }
  }

  async function handlePdfFileChange(
    event: React.ChangeEvent<HTMLInputElement>
  ) {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setFeedback(null);
    setUploading(true);

    try {
      const token = await getAccessToken();
      const uploaded = await uploadAdminResourcePdf(token, file);
      setFilePath(uploaded.storagePath);
      setFileName(uploaded.originalFileName);
      setUploadedSize(uploaded.fileSize);
      setPreviewUrl(uploaded.publicUrl);
      setSha256Checksum(uploaded.sha256Checksum);
      setFeedback(
        `Uploaded "${uploaded.originalFileName}" (${formatBytes(uploaded.fileSize)}). Save the resource to persist this file.`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to upload PDF.");
    } finally {
      setUploading(false);
      event.target.value = "";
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
      const created = await createAdminResourceCategory(token, {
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

    if (!filePath.trim()) {
      setError(
        sourceMode === "upload_pdf"
          ? "Please upload a PDF file before saving."
          : "Please enter a valid resource URL."
      );
      return;
    }

    setSaving(true);
    const resolvedFileType: ResourceFileType =
      sourceMode === "external_link" ? "text/uri-list" : "application/pdf";

    try {
      const token = await getAccessToken();
      const payload = {
        title: title.trim(),
        slug: slug.trim(),
        description: description.trim() ? description.trim() : null,
        filePath: filePath.trim(),
        fileName: fileName.trim() ? fileName.trim() : undefined,
        fileType: resolvedFileType,
        ...(sourceMode === "upload_pdf" && uploadedSize
          ? { fileSize: uploadedSize }
          : {}),
        ...(sha256Checksum ? { sha256Checksum } : {}),
        categoryIds: selectedCategoryIds,
      };

      if (mode === "create") {
        const created = await createAdminResource(token, payload);
        router.push(`/admin/study-resources/${created.id}/edit`);
        router.refresh();
        return;
      }

      if (initialResource) {
        const updated = await updateAdminResource(
          token,
          initialResource.id,
          payload
        );
        setStatus(updated.status);
        setPreviewUrl(updated.downloadUrl);
        setFeedback("Changes saved.");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save study resource."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishToggle() {
    if (!initialResource) return;
    setError(null);
    setFeedback(null);
    setSaving(true);
    try {
      const token = await getAccessToken();
      const updated =
        status === "published"
          ? await unpublishAdminResource(token, initialResource.id)
          : await publishAdminResource(token, initialResource.id);
      setStatus(updated.status);
      setFeedback(
        updated.status === "published"
          ? "Resource published and live on the public website."
          : "Resource unpublished and moved to draft."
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
    if (!initialResource) return;
    const confirmed = window.confirm(
      `Delete "${initialResource.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setError(null);
    setSaving(true);
    try {
      const token = await getAccessToken();
      await deleteAdminResource(token, initialResource.id);
      router.push("/admin/study-resources");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete resource."
      );
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSave} className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-kardashev-black/10 pb-5">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/study-resources"
            className="inline-flex items-center gap-1.5 text-sm text-[#595959] hover:text-kardashev-black"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Study Resources</span>
          </Link>
          <span className="border border-kardashev-black/20 bg-kardashev-offwhite px-2.5 py-0.5 text-xs font-medium uppercase tracking-wider text-kardashev-black">
            {status}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" disabled={saving || uploading}>
            {saving
              ? "Saving..."
              : mode === "create"
                ? "Save Draft"
                : "Save Changes"}
          </Button>

          {mode === "edit" && initialResource && (
            <>
              <Button
                type="button"
                variant="outline"
                disabled={saving || uploading}
                onClick={handlePublishToggle}
              >
                {status === "published" ? "Unpublish" : "Publish"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                disabled={saving || uploading}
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
              htmlFor="resource-title"
              className="block text-sm font-medium text-kardashev-black"
            >
              Resource Title *
            </label>
            <input
              id="resource-title"
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="Enter study resource title"
              className="mt-1.5 h-11 w-full border border-kardashev-black/20 bg-kardashev-white px-3.5 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="resource-slug"
              className="block text-sm font-medium text-kardashev-black"
            >
              Slug *
            </label>
            <input
              id="resource-slug"
              type="text"
              required
              value={slug}
              onChange={(e) => {
                setSlugEdited(true);
                setSlug(slugify(e.target.value));
              }}
              placeholder="resource-url-slug"
              className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3.5 font-mono text-xs text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="resource-description"
              className="block text-sm font-medium text-kardashev-black"
            >
              Description
            </label>
            <textarea
              id="resource-description"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe what this study resource covers and its exam relevance..."
              className="mt-1.5 w-full border border-kardashev-black/20 bg-kardashev-white p-3.5 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <div className="space-y-4 border border-kardashev-black/15 bg-kardashev-offwhite p-5">
            <div>
              <p className="font-display text-sm font-semibold uppercase tracking-wider text-kardashev-black">
                Resource Source
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => handleSourceModeChange("upload_pdf")}
                  className={
                    sourceMode === "upload_pdf"
                      ? "border border-kardashev-black bg-kardashev-black px-3 py-1.5 text-xs font-medium text-kardashev-white"
                      : "border border-kardashev-black/20 bg-kardashev-white px-3 py-1.5 text-xs font-medium text-kardashev-black"
                  }
                >
                  Upload PDF (Supabase Storage)
                </button>
                <button
                  type="button"
                  onClick={() => handleSourceModeChange("external_link")}
                  className={
                    sourceMode === "external_link"
                      ? "border border-kardashev-black bg-kardashev-black px-3 py-1.5 text-xs font-medium text-kardashev-white"
                      : "border border-kardashev-black/20 bg-kardashev-white px-3 py-1.5 text-xs font-medium text-kardashev-black"
                  }
                >
                  External Reference Link
                </button>
                <button
                  type="button"
                  onClick={() => handleSourceModeChange("external_pdf")}
                  className={
                    sourceMode === "external_pdf"
                      ? "border border-kardashev-black bg-kardashev-black px-3 py-1.5 text-xs font-medium text-kardashev-white"
                      : "border border-kardashev-black/20 bg-kardashev-white px-3 py-1.5 text-xs font-medium text-kardashev-black"
                  }
                >
                  External PDF URL
                </button>
              </div>
            </div>

            {sourceMode === "upload_pdf" ? (
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="pdf-file-input"
                    className="block text-sm font-medium text-kardashev-black"
                  >
                    Select PDF File (Max 20 MB)
                  </label>
                  <div className="mt-2 flex flex-wrap items-center gap-3">
                    <label
                      htmlFor="pdf-file-input"
                      className="inline-flex cursor-pointer items-center gap-2 border border-kardashev-black bg-kardashev-white px-4 py-2 text-xs font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
                    >
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {uploading ? "Uploading PDF..." : "Choose PDF File"}
                      </span>
                    </label>
                    <input
                      id="pdf-file-input"
                      type="file"
                      accept=".pdf,application/pdf"
                      disabled={uploading}
                      onChange={handlePdfFileChange}
                      className="sr-only"
                    />
                  </div>
                </div>

                {filePath && filePath.startsWith("resources/") && (
                  <div className="border border-kardashev-black/15 bg-kardashev-white p-4 text-xs">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 font-medium text-kardashev-black">
                        <FileText className="h-4 w-4" aria-hidden="true" />
                        <span>{fileName || "Uploaded PDF"}</span>
                        {uploadedSize !== null && (
                          <span className="text-[#595959]">
                            ({formatBytes(uploadedSize)})
                          </span>
                        )}
                      </div>
                      {previewUrl && (
                        <a
                          href={previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-kardashev-black underline"
                        >
                          <span>Preview</span>
                          <ExternalLink
                            className="h-3 w-3"
                            aria-hidden="true"
                          />
                        </a>
                      )}
                    </div>
                    <p className="mt-1 font-mono text-[11px] text-[#595959]">
                      Storage path: {filePath}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div>
                <label
                  htmlFor="resource-url"
                  className="block text-sm font-medium text-kardashev-black"
                >
                  {sourceMode === "external_pdf"
                    ? "External PDF URL *"
                    : "External Reference URL *"}
                </label>
                <input
                  id="resource-url"
                  type="url"
                  required
                  value={filePath}
                  onChange={(e) => setFilePath(e.target.value)}
                  placeholder="https://..."
                  className="mt-1.5 h-11 w-full border border-kardashev-black/20 bg-kardashev-white px-3.5 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="resource-filename"
                className="block text-sm font-medium text-kardashev-black"
              >
                Display File / Label Name
              </label>
              <input
                id="resource-filename"
                type="text"
                value={fileName}
                onChange={(e) => setFileName(e.target.value)}
                placeholder="Optional display name"
                className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3.5 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
            </div>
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
                  No resource categories yet. Add one below.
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

          {mode === "edit" && initialResource && (
            <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="flex items-center gap-1.5 font-display text-sm font-semibold uppercase tracking-wider text-kardashev-black">
                  <History className="h-4 w-4" aria-hidden="true" />
                  <span>Version History</span>
                </h2>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={async () => {
                    try {
                      const token = await getAccessToken();
                      const list = await listAdminResourceVersions(
                        token,
                        initialResource.id
                      );
                      setVersions(list);
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : "Failed to load versions."
                      );
                    }
                  }}
                >
                  Load
                </Button>
              </div>
              {versions.length === 0 ? (
                <p className="mt-2 text-xs text-[#595959]">
                  Click Load to inspect previous PDF versions.
                </p>
              ) : (
                <div className="mt-3 space-y-2.5">
                  {versions.map((ver) => (
                    <div
                      key={ver.id}
                      className="border border-kardashev-black/10 bg-kardashev-white p-3 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-kardashev-black">
                          v{ver.versionNumber} — {ver.fileName}
                        </span>
                        {ver.isActive ? (
                          <span className="bg-kardashev-black px-1.5 py-0.5 text-[10px] uppercase text-kardashev-white">
                            Active
                          </span>
                        ) : (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            disabled={restoringVersionId === ver.id}
                            onClick={async () => {
                              setRestoringVersionId(ver.id);
                              setError(null);
                              try {
                                const token = await getAccessToken();
                                const updated =
                                  await restoreAdminResourceVersion(
                                    token,
                                    initialResource.id,
                                    ver.id
                                  );
                                setFilePath(updated.filePath);
                                setFileName(updated.fileName);
                                setUploadedSize(updated.fileSize);
                                setPreviewUrl(updated.downloadUrl);
                                const refreshed =
                                  await listAdminResourceVersions(
                                    token,
                                    initialResource.id
                                  );
                                setVersions(refreshed);
                                setFeedback(
                                  `Restored version v${ver.versionNumber}.`
                                );
                              } catch (err) {
                                setError(
                                  err instanceof Error
                                    ? err.message
                                    : "Failed to restore version."
                                );
                              } finally {
                                setRestoringVersionId(null);
                              }
                            }}
                          >
                            <RotateCcw
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                            <span>Restore</span>
                          </Button>
                        )}
                      </div>
                      <p className="mt-1 text-[11px] text-[#595959]">
                        {new Date(ver.createdAt).toLocaleString()} ·{" "}
                        {ver.uploader.fullName}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>
    </form>
  );
}
