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
  AdminQuizDto,
  AttemptStateDto,
  FinalizedAttemptResultDto,
  PublishedQuizDetailDto,
  PublishedQuizSummaryDto,
} from "@/types/quizzes";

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

export async function listPublicQuizCategories(): Promise<
  ArticleCategoryDto[]
> {
  const res = await fetch(
    getApiUrl("/categories?contentType=quiz"),
    buildPublicFetchOptions("categories", undefined, CATEGORIES_REVALIDATE_SECONDS)
  );
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function listPublishedQuizzes(
  params: {
    page?: number;
    limit?: number;
    category?: string;
    q?: string;
  },
  cacheOptions?: PublicCacheOptions
): Promise<PaginatedResult<PublishedQuizSummaryDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/quizzes?${qs}` : "/quizzes"),
    buildPublicFetchOptions("quizzes", cacheOptions)
  );
  return parseApiResponse<PaginatedResult<PublishedQuizSummaryDto>>(res);
}

export async function getPublishedQuizBySlug(
  slug: string,
  cacheOptions?: PublicCacheOptions
): Promise<PublishedQuizDetailDto | null> {
  const res = await fetch(
    getApiUrl(`/quizzes/${encodeURIComponent(slug)}`),
    buildPublicFetchOptions("quizzes", cacheOptions)
  );
  if (res.status === 404) {
    return null;
  }
  return parseApiResponse<PublishedQuizDetailDto>(res);
}

export async function listAdminQuizCategories(
  accessToken: string
): Promise<ArticleCategoryDto[]> {
  const res = await fetch(getApiUrl("/categories/admin?contentType=quiz"), {
    headers: authHeaders(accessToken),
    cache: "no-store",
  });
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function createAdminQuizCategory(
  accessToken: string,
  input: { name: string; slug: string }
): Promise<ArticleCategoryDto> {
  const res = await fetch(getApiUrl("/categories"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({
      name: input.name,
      slug: input.slug,
      contentType: "quiz",
    }),
  });
  const data = await parseApiResponse<ArticleCategoryDto>(res);
  void triggerPublicRevalidation(["categories"]);
  return data;
}

export async function listAdminQuizzes(
  accessToken: string,
  params: {
    page?: number;
    limit?: number;
    status?: PublishStatus;
    categoryId?: string;
    q?: string;
    deletedView?: "active" | "archived" | "all";
  }
): Promise<PaginatedResult<AdminQuizDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.status) sp.set("status", params.status);
  if (params.categoryId) sp.set("categoryId", params.categoryId);
  if (params.q) sp.set("q", params.q);
  if (params.deletedView) sp.set("deletedView", params.deletedView);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/quizzes/admin?${qs}` : "/quizzes/admin"),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<PaginatedResult<AdminQuizDto>>(res);
}

export async function getAdminQuizById(
  accessToken: string,
  id: string
): Promise<AdminQuizDto> {
  const res = await fetch(
    getApiUrl(`/quizzes/admin/${encodeURIComponent(id)}`),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<AdminQuizDto>(res);
}

export interface UpsertQuizPayload {
  title: string;
  slug: string;
  description?: string | null;
  instructions?: string | null;
  durationMinutes: number | null;
  categoryIds: string[];
  questions: Array<{
    questionId: string;
    marksOverride?: number | null;
    negativeMarksOverride?: number | null;
  }>;
}

export async function createAdminQuiz(
  accessToken: string,
  payload: UpsertQuizPayload
): Promise<AdminQuizDto> {
  const res = await fetch(getApiUrl("/quizzes"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  return parseApiResponse<AdminQuizDto>(res);
}

export async function updateAdminQuiz(
  accessToken: string,
  id: string,
  payload: Partial<UpsertQuizPayload>
): Promise<AdminQuizDto> {
  const res = await fetch(getApiUrl(`/quizzes/${encodeURIComponent(id)}`), {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  const data = await parseApiResponse<AdminQuizDto>(res);
  void triggerPublicRevalidation(["quizzes"]);
  return data;
}

export async function publishAdminQuiz(
  accessToken: string,
  id: string
): Promise<AdminQuizDto> {
  const res = await fetch(
    getApiUrl(`/quizzes/${encodeURIComponent(id)}/publish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminQuizDto>(res);
  void triggerPublicRevalidation(["quizzes"]);
  return data;
}

export async function unpublishAdminQuiz(
  accessToken: string,
  id: string
): Promise<AdminQuizDto> {
  const res = await fetch(
    getApiUrl(`/quizzes/${encodeURIComponent(id)}/unpublish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminQuizDto>(res);
  void triggerPublicRevalidation(["quizzes"]);
  return data;
}

export async function deleteAdminQuiz(
  accessToken: string,
  id: string
): Promise<void> {
  const res = await fetch(getApiUrl(`/quizzes/${encodeURIComponent(id)}`), {
    method: "DELETE",
    headers: authHeaders(accessToken),
  });
  await parseApiResponse<{ deleted: boolean }>(res);
  void triggerPublicRevalidation(["quizzes"]);
}

// Same-origin Next.js Route Handler proxies (HttpOnly cookies, zero raw token exposure in browser JS)
export async function startMockTestAttempt(
  slug: string
): Promise<AttemptStateDto> {
  const res = await fetch(
    `/api/practice/tests/${encodeURIComponent(slug)}/attempts`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }
  );
  return parseApiResponse<AttemptStateDto>(res);
}

export async function getActiveMockTestAttempt(
  slug: string,
  attemptId?: string
): Promise<AttemptStateDto | null> {
  const qs = attemptId ? `?attemptId=${encodeURIComponent(attemptId)}` : "";
  const res = await fetch(
    `/api/practice/tests/${encodeURIComponent(slug)}/attempts${qs}`,
    {
      method: "GET",
      cache: "no-store",
    }
  );
  if (res.status === 404) {
    return null;
  }
  return parseApiResponse<AttemptStateDto>(res);
}

export async function saveMockTestAnswer(
  attemptId: string,
  payload: { questionId: string; selectedOptionId: string | null }
): Promise<{
  attemptId: string;
  questionId: string;
  selectedOptionId: string | null;
  updatedAt: string;
  serverNow: string;
}> {
  const res = await fetch(
    `/api/practice/attempts/${encodeURIComponent(attemptId)}/answers`,
    {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }
  );
  return parseApiResponse(res);
}

export async function submitMockTestAttempt(
  attemptId: string
): Promise<FinalizedAttemptResultDto> {
  const res = await fetch(
    `/api/practice/attempts/${encodeURIComponent(attemptId)}/submit`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
    }
  );
  return parseApiResponse<FinalizedAttemptResultDto>(res);
}
