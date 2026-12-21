import {
  CATEGORIES_REVALIDATE_SECONDS,
  buildPublicFetchOptions,
  type PublicCacheOptions,
} from "@/lib/cache";
import { triggerPublicRevalidation } from "@/lib/revalidate-client";
import { getApiUrl } from "@/services/api-client";
import type {
  ArticleCategoryDto,
  PaginatedResult,
  PublishStatus,
} from "@/types/articles";
import type {
  AdminQuestionDto,
  CheckQuestionAnswerResultDto,
  PublicQuestionDto,
  QuestionDifficulty,
} from "@/types/questions";

interface ApiSuccess<T> {
  success: true;
  data: T;
}

interface ApiFailure {
  success: false;
  error?: {
    code?: string;
    message?: string;
  };
}

async function parseApiResponse<T>(response: Response): Promise<T> {
  const json = (await response.json()) as ApiSuccess<T> | ApiFailure;
  if (!response.ok || !json.success) {
    const message =
      !json.success && json.error?.message
        ? json.error.message
        : `Request failed with status ${response.status}`;
    throw new Error(message);
  }
  return json.data;
}

function authHeaders(accessToken: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };
}

export async function listPublicQuestionCategories(): Promise<
  ArticleCategoryDto[]
> {
  const res = await fetch(
    getApiUrl("/categories?contentType=question"),
    buildPublicFetchOptions("categories", undefined, CATEGORIES_REVALIDATE_SECONDS)
  );
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function listPublishedQuestions(
  params: {
    page?: number;
    limit?: number;
    category?: string;
    difficulty?: QuestionDifficulty;
    q?: string;
  },
  cacheOptions?: PublicCacheOptions
): Promise<PaginatedResult<PublicQuestionDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.category) sp.set("category", params.category);
  if (params.difficulty) sp.set("difficulty", params.difficulty);
  if (params.q) sp.set("q", params.q);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/questions?${qs}` : "/questions"),
    buildPublicFetchOptions("questions", cacheOptions)
  );
  return parseApiResponse<PaginatedResult<PublicQuestionDto>>(res);
}

export async function getPublishedQuestionBySlug(
  slug: string,
  cacheOptions?: PublicCacheOptions
): Promise<PublicQuestionDto | null> {
  const res = await fetch(
    getApiUrl(`/questions/${encodeURIComponent(slug)}`),
    buildPublicFetchOptions("questions", cacheOptions)
  );
  if (res.status === 404) {
    return null;
  }
  return parseApiResponse<PublicQuestionDto>(res);
}

export async function checkPublicQuestionAnswer(
  slug: string,
  selectedOptionId: string
): Promise<CheckQuestionAnswerResultDto> {
  const res = await fetch(
    getApiUrl(`/questions/${encodeURIComponent(slug)}/check`),
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ selectedOptionId }),
    }
  );
  return parseApiResponse<CheckQuestionAnswerResultDto>(res);
}

export async function listAdminQuestionCategories(
  accessToken: string
): Promise<ArticleCategoryDto[]> {
  const res = await fetch(getApiUrl("/categories/admin?contentType=question"), {
    headers: authHeaders(accessToken),
    cache: "no-store",
  });
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function createAdminQuestionCategory(
  accessToken: string,
  input: { name: string; slug: string }
): Promise<ArticleCategoryDto> {
  const res = await fetch(getApiUrl("/categories"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({
      name: input.name,
      slug: input.slug,
      contentType: "question",
    }),
  });
  const data = await parseApiResponse<ArticleCategoryDto>(res);
  void triggerPublicRevalidation(["categories"]);
  return data;
}

export async function listAdminQuestions(
  accessToken: string,
  params: {
    page?: number;
    limit?: number;
    status?: PublishStatus;
    difficulty?: QuestionDifficulty;
    categoryId?: string;
    q?: string;
    deletedView?: "active" | "archived" | "all";
  }
): Promise<PaginatedResult<AdminQuestionDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.status) sp.set("status", params.status);
  if (params.difficulty) sp.set("difficulty", params.difficulty);
  if (params.categoryId) sp.set("categoryId", params.categoryId);
  if (params.q) sp.set("q", params.q);
  if (params.deletedView) sp.set("deletedView", params.deletedView);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/questions/admin?${qs}` : "/questions/admin"),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<PaginatedResult<AdminQuestionDto>>(res);
}

export async function getAdminQuestionById(
  accessToken: string,
  id: string
): Promise<AdminQuestionDto> {
  const res = await fetch(
    getApiUrl(`/questions/admin/${encodeURIComponent(id)}`),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<AdminQuestionDto>(res);
}

export interface UpsertQuestionPayload {
  questionText: string;
  slug: string;
  explanation?: string | null;
  difficulty: QuestionDifficulty;
  topic?: string | null;
  marks: number;
  negativeMarks: number;
  categoryIds: string[];
  options: Array<{
    optionText: string;
    isCorrect: boolean;
  }>;
}

export async function createAdminQuestion(
  accessToken: string,
  payload: UpsertQuestionPayload
): Promise<AdminQuestionDto> {
  const res = await fetch(getApiUrl("/questions"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  return parseApiResponse<AdminQuestionDto>(res);
}

export async function updateAdminQuestion(
  accessToken: string,
  id: string,
  payload: Partial<UpsertQuestionPayload>
): Promise<AdminQuestionDto> {
  const res = await fetch(getApiUrl(`/questions/${encodeURIComponent(id)}`), {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  const data = await parseApiResponse<AdminQuestionDto>(res);
  void triggerPublicRevalidation(["questions", "quizzes"]);
  return data;
}

export async function publishAdminQuestion(
  accessToken: string,
  id: string
): Promise<AdminQuestionDto> {
  const res = await fetch(
    getApiUrl(`/questions/${encodeURIComponent(id)}/publish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminQuestionDto>(res);
  void triggerPublicRevalidation(["questions", "quizzes"]);
  return data;
}

export async function unpublishAdminQuestion(
  accessToken: string,
  id: string
): Promise<AdminQuestionDto> {
  const res = await fetch(
    getApiUrl(`/questions/${encodeURIComponent(id)}/unpublish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminQuestionDto>(res);
  void triggerPublicRevalidation(["questions", "quizzes"]);
  return data;
}

export async function deleteAdminQuestion(
  accessToken: string,
  id: string
): Promise<void> {
  const res = await fetch(getApiUrl(`/questions/${encodeURIComponent(id)}`), {
    method: "DELETE",
    headers: authHeaders(accessToken),
  });
  await parseApiResponse<{ deleted: boolean }>(res);
  void triggerPublicRevalidation(["questions", "quizzes"]);
}
