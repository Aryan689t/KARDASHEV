"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { listAdminQuestions } from "@/services/questions.service";
import {
  createAdminQuiz,
  createAdminQuizCategory,
  deleteAdminQuiz,
  listAdminQuizCategories,
  publishAdminQuiz,
  unpublishAdminQuiz,
  updateAdminQuiz,
} from "@/services/quizzes.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type { AdminQuestionDto } from "@/types/questions";
import type { AdminQuizDto } from "@/types/quizzes";

interface QuizEditorFormProps {
  mode: "create" | "edit";
  initialQuiz?: AdminQuizDto;
}

interface SelectedQuestionRow {
  questionId: string;
  questionText: string;
  difficulty: string;
  topic: string | null;
  defaultMarks: string;
  defaultNegativeMarks: string;
  marksOverride: string;
  negativeMarksOverride: string;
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

export function QuizEditorForm({ mode, initialQuiz }: QuizEditorFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialQuiz?.title ?? "");
  const [slug, setSlug] = useState(initialQuiz?.slug ?? "");
  const [slugTouched, setSlugTouched] = useState(mode === "edit");
  const [description, setDescription] = useState(
    initialQuiz?.description ?? ""
  );
  const [instructions, setInstructions] = useState(
    initialQuiz?.instructions ?? ""
  );
  const [durationMinutes, setDurationMinutes] = useState(
    initialQuiz?.durationMinutes ? String(initialQuiz.durationMinutes) : "60"
  );
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    initialQuiz?.categories.map((c) => c.category.id) ?? []
  );
  const [selectedQuestions, setSelectedQuestions] = useState<
    SelectedQuestionRow[]
  >(
    initialQuiz?.quizQuestions.map((qq) => ({
      questionId: qq.questionId,
      questionText: qq.question.questionText,
      difficulty: qq.question.difficulty,
      topic: qq.question.topic,
      defaultMarks: String(qq.question.marks),
      defaultNegativeMarks: String(qq.question.negativeMarks),
      marksOverride:
        qq.marksOverride !== null && qq.marksOverride !== undefined
          ? String(qq.marksOverride)
          : "",
      negativeMarksOverride:
        qq.negativeMarksOverride !== null &&
        qq.negativeMarksOverride !== undefined
          ? String(qq.negativeMarksOverride)
          : "",
    })) ?? []
  );

  const [categories, setCategories] = useState<ArticleCategoryDto[]>([]);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [creatingCategory, setCreatingCategory] = useState(false);

  // Question Bank picker state (published questions only)
  const [bankSearch, setBankSearch] = useState("");
  const [bankQuestions, setBankQuestions] = useState<AdminQuestionDto[]>([]);
  const [loadingBank, setLoadingBank] = useState(false);

  const [showPreview, setShowPreview] = useState(false);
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
    async function loadInitial() {
      try {
        const token = await getAccessToken();
        const [cats, bankRes] = await Promise.all([
          listAdminQuizCategories(token),
          listAdminQuestions(token, { status: "published", limit: 20 }),
        ]);
        if (active) {
          setCategories(cats);
          setBankQuestions(bankRes.items);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Failed to load categories or Question Bank."
          );
        }
      }
    }
    void loadInitial();
    return () => {
      active = false;
    };
  }, []);

  async function handleBankSearch() {
    setLoadingBank(true);
    try {
      const token = await getAccessToken();
      const res = await listAdminQuestions(token, {
        status: "published",
        q: bankSearch.trim() || undefined,
        limit: 20,
      });
      setBankQuestions(res.items);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to search Question Bank."
      );
    } finally {
      setLoadingBank(false);
    }
  }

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
      const created = await createAdminQuizCategory(token, {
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

  function addQuestionFromBank(q: AdminQuestionDto) {
    if (selectedQuestions.some((item) => item.questionId === q.id)) return;
    setSelectedQuestions((prev) => [
      ...prev,
      {
        questionId: q.id,
        questionText: q.questionText,
        difficulty: q.difficulty,
        topic: q.topic,
        defaultMarks: String(q.marks),
        defaultNegativeMarks: String(q.negativeMarks),
        marksOverride: "",
        negativeMarksOverride: "",
      },
    ]);
  }

  function removeQuestion(questionId: string) {
    setSelectedQuestions((prev) =>
      prev.filter((item) => item.questionId !== questionId)
    );
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= selectedQuestions.length) return;
    setSelectedQuestions((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }

  function updateOverride(
    questionId: string,
    field: "marksOverride" | "negativeMarksOverride",
    value: string
  ) {
    setSelectedQuestions((prev) =>
      prev.map((item) =>
        item.questionId === questionId ? { ...item, [field]: value } : item
      )
    );
  }

  function buildValidatedPayload() {
    const trimmedTitle = title.trim();
    const trimmedSlug = slug.trim();
    if (!trimmedTitle) {
      throw new Error("Mock test title is required.");
    }
    if (!trimmedSlug) {
      throw new Error("URL slug is required.");
    }

    const parsedDuration = Number(durationMinutes);
    if (!Number.isInteger(parsedDuration) || parsedDuration < 1) {
      throw new Error("Duration must be a whole number of at least 1 minute.");
    }

    const questionsPayload = selectedQuestions.map((q) => {
      const mOver = q.marksOverride.trim();
      const nOver = q.negativeMarksOverride.trim();
      return {
        questionId: q.questionId,
        marksOverride: mOver ? Number(mOver) : null,
        negativeMarksOverride: nOver ? Number(nOver) : null,
      };
    });

    return {
      title: trimmedTitle,
      slug: trimmedSlug,
      description: description.trim() || null,
      instructions: instructions.trim() || null,
      durationMinutes: parsedDuration,
      categoryIds: selectedCategoryIds,
      questions: questionsPayload,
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
        const created = await createAdminQuiz(token, payload);
        router.push(`/admin/quizzes/${created.id}/edit`);
        router.refresh();
        return;
      }

      if (initialQuiz) {
        await updateAdminQuiz(token, initialQuiz.id, payload);
        setFeedback("Mock test saved.");
        router.refresh();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save mock test."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handlePublishToggle() {
    if (!initialQuiz) return;
    setPublishing(true);
    setError(null);
    setFeedback(null);

    try {
      const token = await getAccessToken();
      if (initialQuiz.status === "published") {
        await unpublishAdminQuiz(token, initialQuiz.id);
        setFeedback("Mock test unpublished and reverted to draft.");
      } else {
        const payload = buildValidatedPayload();
        await updateAdminQuiz(token, initialQuiz.id, payload);
        await publishAdminQuiz(token, initialQuiz.id);
        setFeedback("Mock test published.");
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to change test status."
      );
    } finally {
      setPublishing(false);
    }
  }

  async function handleDelete() {
    if (!initialQuiz) return;
    const confirmed = window.confirm(
      `Delete "${initialQuiz.title}"? This action cannot be undone.`
    );
    if (!confirmed) return;

    setDeleting(true);
    setError(null);
    try {
      const token = await getAccessToken();
      await deleteAdminQuiz(token, initialQuiz.id);
      router.push("/admin/quizzes");
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to delete mock test."
      );
      setDeleting(false);
    }
  }

  const isPublished = initialQuiz?.status === "published";

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-kardashev-black/10 pb-4">
        <Link
          href="/admin/quizzes"
          className="inline-flex items-center gap-2 text-sm font-medium text-[#595959] hover:text-kardashev-black"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Mock Tests</span>
        </Link>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setShowPreview((p) => !p)}
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
            <span>{showPreview ? "Close Preview" : "Preview Test"}</span>
          </Button>

          {mode === "edit" && initialQuiz && (
            <>
              <span
                className={
                  isPublished
                    ? "bg-kardashev-black px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-kardashev-white"
                    : "border border-kardashev-black/20 px-2.5 py-1 text-xs font-medium uppercase tracking-wider text-[#595959]"
                }
              >
                {initialQuiz.status}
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
                disabled={
                  deleting || saving || initialQuiz._count.attempts > 0
                }
                onClick={() => void handleDelete()}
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

      {showPreview && (
        <section
          aria-label="Mock Test Preview"
          className="space-y-4 border-2 border-kardashev-black bg-kardashev-offwhite p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
                Test Preview
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-kardashev-black">
                {title || "Untitled Mock Test"}
              </h2>
              <p className="mt-1 text-xs text-[#595959]">
                Duration: {durationMinutes || 0} min · {selectedQuestions.length}{" "}
                questions
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowPreview(false)}
              aria-label="Close preview"
              className="text-[#595959] hover:text-kardashev-black"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          {instructions && (
            <p className="whitespace-pre-line border-t border-kardashev-black/10 pt-3 text-sm text-[#262626]">
              {instructions}
            </p>
          )}
          <ol className="list-decimal space-y-2 border-t border-kardashev-black/10 pl-5 pt-3 text-sm text-kardashev-black">
            {selectedQuestions.map((q) => (
              <li key={q.questionId}>
                {q.questionText}{" "}
                <span className="text-xs text-[#595959]">
                  (+{q.marksOverride || q.defaultMarks} / -
                  {q.negativeMarksOverride || q.defaultNegativeMarks})
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="space-y-4">
            <div>
              <label
                htmlFor="quiz-title"
                className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
              >
                Mock Test Title *
              </label>
              <input
                id="quiz-title"
                type="text"
                required
                maxLength={255}
                value={title}
                onChange={(e) => handleTitleChange(e.target.value)}
                placeholder="e.g., UPSC CSE Prelims GS Paper I — Full Length Test 01"
                className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="quiz-slug"
                  className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
                >
                  URL Slug *
                </label>
                <input
                  id="quiz-slug"
                  type="text"
                  required
                  maxLength={280}
                  value={slug}
                  onChange={(e) => {
                    setSlugTouched(true);
                    setSlug(e.target.value);
                  }}
                  className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 font-mono text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="quiz-duration"
                  className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
                >
                  Duration (Minutes) *
                </label>
                <input
                  id="quiz-duration"
                  type="number"
                  min={1}
                  max={600}
                  required
                  value={durationMinutes}
                  onChange={(e) => setDurationMinutes(e.target.value)}
                  className="mt-1.5 h-10 w-full border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="quiz-description"
                className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
              >
                Description
              </label>
              <textarea
                id="quiz-description"
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Syllabus coverage and test overview..."
                className="mt-1.5 w-full border border-kardashev-black/20 bg-kardashev-white p-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
            </div>

            <div>
              <label
                htmlFor="quiz-instructions"
                className="block text-xs font-medium uppercase tracking-wider text-[#595959]"
              >
                Candidate Instructions
              </label>
              <textarea
                id="quiz-instructions"
                rows={4}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Marking scheme, timing rules, and general guidelines shown before starting..."
                className="mt-1.5 w-full border border-kardashev-black/20 bg-kardashev-white p-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
              />
            </div>
          </div>

          <section className="space-y-4 border border-kardashev-black/15 bg-kardashev-offwhite p-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-semibold text-kardashev-black">
                Selected Questions ({selectedQuestions.length})
              </h2>
              <span className="text-xs text-[#595959]">
                Leave overrides blank to use Question Bank defaults
              </span>
            </div>

            {selectedQuestions.length === 0 ? (
              <p className="border border-kardashev-black/10 bg-kardashev-white p-4 text-xs text-[#595959]">
                No questions selected yet. Add published questions from the
                Question Bank below.
              </p>
            ) : (
              <div className="space-y-3">
                {selectedQuestions.map((q, index) => (
                  <div
                    key={q.questionId}
                    className="space-y-3 border border-kardashev-black/15 bg-kardashev-white p-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-[#595959]">
                          Q{index + 1} ·{" "}
                          <span className="capitalize">{q.difficulty}</span>
                          {q.topic ? ` · ${q.topic}` : ""}
                        </p>
                        <p className="text-sm font-medium text-kardashev-black">
                          {q.questionText}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={index === 0}
                          onClick={() => moveQuestion(index, -1)}
                          aria-label={`Move question ${index + 1} up`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={index === selectedQuestions.length - 1}
                          onClick={() => moveQuestion(index, 1)}
                          aria-label={`Move question ${index + 1} down`}
                        >
                          <ArrowDown
                            className="h-3.5 w-3.5"
                            aria-hidden="true"
                          />
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => removeQuestion(q.questionId)}
                          aria-label={`Remove question ${index + 1}`}
                          className="text-red-700 hover:bg-red-50"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    <div className="grid gap-3 border-t border-kardashev-black/10 pt-3 sm:grid-cols-2">
                      <div>
                        <label className="block text-[11px] uppercase tracking-wider text-[#595959]">
                          Marks Override (Default: {q.defaultMarks})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={q.marksOverride}
                          onChange={(e) =>
                            updateOverride(
                              q.questionId,
                              "marksOverride",
                              e.target.value
                            )
                          }
                          placeholder={q.defaultMarks}
                          className="mt-1 h-8 w-full border border-kardashev-black/20 px-2.5 text-xs text-kardashev-black focus:border-kardashev-black focus:outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] uppercase tracking-wider text-[#595959]">
                          Negative Marks Override (Default:{" "}
                          {q.defaultNegativeMarks})
                        </label>
                        <input
                          type="number"
                          step="0.01"
                          min="0"
                          value={q.negativeMarksOverride}
                          onChange={(e) =>
                            updateOverride(
                              q.questionId,
                              "negativeMarksOverride",
                              e.target.value
                            )
                          }
                          placeholder={q.defaultNegativeMarks}
                          className="mt-1 h-8 w-full border border-kardashev-black/20 px-2.5 text-xs text-kardashev-black focus:border-kardashev-black focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="space-y-4 border border-kardashev-black/15 bg-kardashev-white p-5">
            <h2 className="font-display text-base font-semibold text-kardashev-black">
              Add Published Questions from Question Bank
            </h2>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={bankSearch}
                  onChange={(e) => setBankSearch(e.target.value)}
                  placeholder="Search published questions..."
                  aria-label="Search published questions"
                  className="h-9 w-full border border-kardashev-black/20 pl-9 pr-3 text-xs text-kardashev-black focus:border-kardashev-black focus:outline-none"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loadingBank}
                onClick={() => void handleBankSearch()}
              >
                {loadingBank ? "Searching..." : "Search"}
              </Button>
            </div>

            <div className="max-h-72 divide-y divide-kardashev-black/10 overflow-y-auto border border-kardashev-black/10">
              {bankQuestions.length === 0 ? (
                <p className="p-4 text-xs text-[#595959]">
                  No published questions found. Publish questions in the Question
                  Bank first.
                </p>
              ) : (
                bankQuestions.map((q) => {
                  const alreadyAdded = selectedQuestions.some(
                    (item) => item.questionId === q.id
                  );
                  return (
                    <div
                      key={q.id}
                      className="flex items-center justify-between gap-3 p-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <p className="line-clamp-2 font-medium text-kardashev-black">
                          {q.questionText}
                        </p>
                        <p className="text-[#595959]">
                          <span className="capitalize">{q.difficulty}</span>
                          {q.topic ? ` · ${q.topic}` : ""} · +{q.marks} / -
                          {q.negativeMarks}
                        </p>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={alreadyAdded}
                        onClick={() => addQuestionFromBank(q)}
                      >
                        {alreadyAdded ? "Added" : "Add"}
                      </Button>
                    </div>
                  );
                })
              )}
            </div>
          </section>
        </div>

        <aside className="space-y-6 border border-kardashev-black/15 bg-kardashev-offwhite p-5">
          <div>
            <h2 className="font-display text-base font-semibold text-kardashev-black">
              Mock Test Categories
            </h2>
            <p className="mt-1 text-xs text-[#595959]">
              At least one quiz category is required before publishing.
            </p>

            <div className="mt-4 space-y-2">
              {categories.length === 0 ? (
                <p className="text-xs text-[#595959]">
                  No quiz categories yet. Add one below.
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
                aria-label="New quiz category name"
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
