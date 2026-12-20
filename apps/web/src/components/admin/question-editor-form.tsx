"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  createAdminQuestion,
  createAdminQuestionCategory,
  deleteAdminQuestion,
  listAdminQuestionCategories,
  publishAdminQuestion,
  unpublishAdminQuestion,
  updateAdminQuestion,
} from "@/services/questions.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type { AdminQuestionDto, QuestionDifficulty } from "@/types/questions";

interface QuestionEditorFormProps {
  mode: "create" | "edit";
  initialQuestion?: AdminQuestionDto;
}

const OPTION_LABELS = ["A", "B", "C", "D"] as const;

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120)
    .replace(/-+$/g, "");
}

function getInitialOptions(initial?: AdminQuestionDto): string[] {
  if (initial && initial.options.length === 4) {
    return initial.options.map((o) => o.optionText);
  }
  return ["", "", "", ""];
}

function getInitialCorrectIndex(initial?: AdminQuestionDto): number {
  if (initial && initial.options.length === 4) {
    const idx = initial.options.findIndex((o) => o.isCorrect);
    return idx >= 0 ? idx : 0;
  }
  return 0;
}

export function QuestionEditorForm({
  mode,
  initialQuestion,
}: QuestionEditorFormProps) {
  const router = useRouter();

  const [questionText, setQuestionText] = useState(
    initialQuestion?.questionText ?? ""
  );
  const [slug, setSlug] = useState(initialQuestion?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [optionTexts, setOptionTexts] = useState<string[]>(() =>
    getInitialOptions(initialQuestion)
  );
  const [correctIndex, setCorrectIndex] = useState<number>(() =>
    getInitialCorrectIndex(initialQuestion)
  );
  const [explanation, setExplanation] = useState(
    initialQuestion?.explanation ?? ""
  );
  const [difficulty, setDifficulty] = useState<QuestionDifficulty>(
    initialQuestion?.difficulty ?? "moderate"
  );
  const [topic, setTopic] = useState(initialQuestion?.topic ?? "");
  const [marks, setMarks] = useState(String(initialQuestion?.marks ?? "2"));
  const [negativeMarks, setNegativeMarks] = useState(
    String(initialQuestion?.negativeMarks ?? "0.66")
  );
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    initialQuestion?.categories.map((c) => c.category.id) ?? []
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
        const cats = await listAdminQuestionCategories(token);
        if (active) {
          setCategories(cats);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load question categories."
          );
        }
      }
    }
    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  function handleQuestionTextChange(nextText: string) {
    setQuestionText(nextText);
    if (!slugTouched) {
      setSlug(slugify(nextText));
    }
  }

  function handleOptionChange(index: number, value: string) {
    setOptionTexts((prev) => prev.map((v, i) => (i === index ? value : v)));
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
      const created = await createAdminQuestionCategory(token, {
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
    const trimmedPrompt = questionText.trim();
    const trimmedSlug = slug.trim();
    if (!trimmedPrompt) {
      throw new Error("Question text is required.");
    }
    if (!trimmedSlug) {
      throw new Error("URL slug is required.");
    }

    const trimmedOptions = optionTexts.map((text) => text.trim());
    if (trimmedOptions.some((text) => !text)) {
      throw new Error("All four answer options must be non-empty.");
    }

    const parsedMarks = Number(marks);
    const parsedNegative = Number(negativeMarks);
    if (!Number.isFinite(parsedMarks) || parsedMarks < 0) {
      throw new Error("Marks must be a non-negative number.");
    }
    if (!Number.isFinite(parsedNegative) || parsedNegative < 0) {
      throw new Error("Negative marks must be a non-negative number.");
    }

    return {
      questionText: trimmedPrompt,
      slug: trimmedSlug,
      explanation: explanation.trim() || null,
      difficulty,
      topic: topic.trim() || null,
      marks: parsedMarks,
      negativeMarks: parsedNegative,
      categoryIds: selectedCategoryIds,
      options: trimmedOptions.map((optionText, index) => ({
        optionText,
        isCorrect: index === correctIndex,
      })),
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
        const created = await createAdminQuestion(token, payload);
        router.push(`/admin/questions/${created.id}/edit`);
        router.refresh();
        return;
      }

      if (initialQuestion) {
        await updateAdminQuestion(token, initialQuestion.id, payload);
        setFeedback("Question saved.");
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save question.");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishToggle() {
    if (!initialQuestion) return;
    setPublishing(true);
    setError(null);
    setFeedback(null);

    try {
      const token = await getAccessToken();
      if (initialQuestion.status === "published") {
        await unpublishAdminQuestion(token, initialQuestion.id);
        setFeedback("Question unpublished and reverted to draft.");
      } else {
        const payload = buildValidatedPayload();
        await updateAdminQuestion(token, initialQuestion.id, payload);
        await publishAdminQuestion(token, initialQuestion.id);
        setFeedback("Question published.");
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to change question status."
      );
    } finally {
      setPublishing(false);
    }
  }

  async function handleDelete() {
    if (!initialQuestion) return;
    const confirmed = window.confirm(
      `Delete question "/${initialQuestion.slug}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeleting(true);
    setError(null);
    try {
      const token = await getAccessToken();
      await deleteAdminQuestion(token, initialQuestion.id);
      router.push("/admin/questions");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete question."
      );
      setDeleting(false);
    }
  }

  const isPublished = initialQuestion?.status === "published";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-kardashev-black/10 pb-4">
        <Link
          href="/admin/questions"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#595959] hover:text-kardashev-black"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Question Bank</span>
        </Link>

        {mode === "edit" && initialQuestion && (
          <div className="flex flex-wrap items-center gap-3">
            <span
              className={
                isPublished
                  ? "bg-kardashev-black px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-kardashev-white"
                  : "border border-kardashev-black/20 px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-[#595959]"
              }
            >
              {initialQuestion.status}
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
              htmlFor="question-text"
              className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
            >
              Question Prompt *
            </label>
            <textarea
              id="question-text"
              required
              rows={4}
              value={questionText}
              onChange={(e) => handleQuestionTextChange(e.target.value)}
              placeholder="Enter the UPSC-style MCQ statement..."
              className="mt-1.5 w-full border border-kardashev-black/20 bg-kardashev-white p-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="question-slug"
              className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
            >
              URL Slug *
            </label>
            <input
              id="question-slug"
              type="text"
              required
              maxLength={280}
              value={slug}
              onChange={(e) => {
                setSlugTouched(true);
                setSlug(e.target.value);
              }}
              placeholder="article-262-river-disputes"
              className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 font-mono text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>

          <fieldset className="space-y-3 border border-kardashev-black/15 bg-kardashev-offwhite p-4">
            <legend className="px-1 text-xs font-medium uppercase tracking-wider text-[#595959]">
              Answer Options (Select 1 Correct Answer) *
            </legend>
            {OPTION_LABELS.map((label, index) => (
              <div key={label} className="flex items-center gap-3">
                <input
                  type="radio"
                  name="correctOption"
                  id={`correct-option-${index}`}
                  checked={correctIndex === index}
                  onChange={() => setCorrectIndex(index)}
                  aria-label={`Mark option ${label} as correct`}
                  className="h-4 w-4 accent-kardashev-black"
                />
                <label
                  htmlFor={`option-input-${index}`}
                  className="w-6 text-xs font-semibold text-kardashev-black"
                >
                  {label}.
                </label>
                <input
                  id={`option-input-${index}`}
                  type="text"
                  required
                  value={optionTexts[index]}
                  onChange={(e) => handleOptionChange(index, e.target.value)}
                  placeholder={`Option ${label}`}
                  className="h-10 flex-1 border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
                />
              </div>
            ))}
          </fieldset>

          <div>
            <label
              htmlFor="question-explanation"
              className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
            >
              Explanation (Revealed only after answer submission)
            </label>
            <textarea
              id="question-explanation"
              rows={4}
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
              placeholder="Explain why the correct option is right and address common distractors..."
              className="mt-1.5 w-full border border-kardashev-black/20 bg-kardashev-white p-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>
        </div>

        <aside className="space-y-6 border border-kardashev-black/15 bg-kardashev-offwhite p-5">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="question-difficulty"
                className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
              >
                Difficulty
              </label>
              <select
                id="question-difficulty"
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as QuestionDifficulty)
                }
                className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              >
                <option value="foundation">Foundation</option>
                <option value="moderate">Moderate</option>
                <option value="advanced">Advanced</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="question-topic"
                className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
              >
                Topic / Sub-theme
              </label>
              <input
                id="question-topic"
                type="text"
                maxLength={150}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="e.g., Constitutional Framework"
                className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="question-marks"
                  className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
                >
                  Marks
                </label>
                <input
                  id="question-marks"
                  type="number"
                  step="0.01"
                  min="0"
                  value={marks}
                  onChange={(e) => setMarks(e.target.value)}
                  className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="question-negative-marks"
                  className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
                >
                  Negative Marks
                </label>
                <input
                  id="question-negative-marks"
                  type="number"
                  step="0.01"
                  min="0"
                  value={negativeMarks}
                  onChange={(e) => setNegativeMarks(e.target.value)}
                  className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-kardashev-black/10 pt-4">
            <h2 className="font-display text-base font-semibold text-kardashev-black">
              Question Categories
            </h2>
            <p className="mt-1 text-xs text-[#595959]">
              At least one question category is required before publishing.
            </p>

            <div className="mt-3 space-y-2">
              {categories.length === 0 ? (
                <p className="text-xs text-[#595959]">
                  No question categories yet. Add one below.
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
                aria-label="New question category name"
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
