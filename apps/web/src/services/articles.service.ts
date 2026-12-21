import {
  CATEGORIES_REVALIDATE_SECONDS,
  buildPublicFetchOptions,
  type PublicCacheOptions,
} from "@/lib/cache";
import { triggerPublicRevalidation } from "@/lib/revalidate-client";
import { getApiUrl } from "@/services/api-client";
import type {
  AdminArticleDto,
  ArticleCategoryDto,
  PaginatedResult,
  PublishStatus,
  PublishedArticleDetailDto,
  PublishedArticleSummaryDto,
  TiptapDocument,
} from "@/types/articles";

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

export async function listPublicArticleCategories(): Promise<
  ArticleCategoryDto[]
> {
  const res = await fetch(
    getApiUrl("/categories?contentType=article"),
    buildPublicFetchOptions("categories", undefined, CATEGORIES_REVALIDATE_SECONDS)
  );
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function listPublishedArticles(
  params: {
    page?: number;
    limit?: number;
    category?: string;
    q?: string;
    sort?: "latest" | "older";
  },
  cacheOptions?: PublicCacheOptions
): Promise<PaginatedResult<PublishedArticleSummaryDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.sort) sp.set("sort", params.sort);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/articles?${qs}` : "/articles"),
    buildPublicFetchOptions("articles", cacheOptions)
  );
  return parseApiResponse<PaginatedResult<PublishedArticleSummaryDto>>(res);
}

export async function getPublishedArticleBySlug(
  slug: string,
  cacheOptions?: PublicCacheOptions
): Promise<PublishedArticleDetailDto | null> {
  const res = await fetch(
    getApiUrl(`/articles/${encodeURIComponent(slug)}`),
    buildPublicFetchOptions("articles", cacheOptions)
  );
  if (res.status === 404) {
    return null;
  }
  return parseApiResponse<PublishedArticleDetailDto>(res);
}

function authHeaders(accessToken: string): HeadersInit {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${accessToken}`,
  };
}

export async function listAdminArticleCategories(
  accessToken: string
): Promise<ArticleCategoryDto[]> {
  const res = await fetch(getApiUrl("/categories/admin?contentType=article"), {
    headers: authHeaders(accessToken),
    cache: "no-store",
  });
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function createAdminArticleCategory(
  accessToken: string,
  input: { name: string; slug: string }
): Promise<ArticleCategoryDto> {
  const res = await fetch(getApiUrl("/categories"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({
      name: input.name,
      slug: input.slug,
      contentType: "article",
    }),
  });
  const data = await parseApiResponse<ArticleCategoryDto>(res);
  void triggerPublicRevalidation(["categories"]);
  return data;
}

export async function listAdminArticles(
  accessToken: string,
  params: {
    page?: number;
    limit?: number;
    status?: PublishStatus;
    categoryId?: string;
    q?: string;
    deletedView?: "active" | "archived" | "all";
  }
): Promise<PaginatedResult<AdminArticleDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.status) sp.set("status", params.status);
  if (params.categoryId) sp.set("categoryId", params.categoryId);
  if (params.q) sp.set("q", params.q);
  if (params.deletedView) sp.set("deletedView", params.deletedView);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/articles/admin?${qs}` : "/articles/admin"),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<PaginatedResult<AdminArticleDto>>(res);
}

export async function getAdminArticleById(
  accessToken: string,
  id: string
): Promise<AdminArticleDto> {
  const res = await fetch(
    getApiUrl(`/articles/admin/${encodeURIComponent(id)}`),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<AdminArticleDto>(res);
}

export interface UpsertArticlePayload {
  title: string;
  slug: string;
  excerpt: string | null;
  content: TiptapDocument;
  featuredImageUrl: string | null;
  categoryIds: string[];
}

export async function createAdminArticle(
  accessToken: string,
  payload: UpsertArticlePayload
): Promise<AdminArticleDto> {
  const res = await fetch(getApiUrl("/articles"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  return parseApiResponse<AdminArticleDto>(res);
}

export async function updateAdminArticle(
  accessToken: string,
  id: string,
  payload: Partial<UpsertArticlePayload>
): Promise<AdminArticleDto> {
  const res = await fetch(getApiUrl(`/articles/${encodeURIComponent(id)}`), {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  const data = await parseApiResponse<AdminArticleDto>(res);
  void triggerPublicRevalidation(["articles"]);
  return data;
}

export async function publishAdminArticle(
  accessToken: string,
  id: string
): Promise<AdminArticleDto> {
  const res = await fetch(
    getApiUrl(`/articles/${encodeURIComponent(id)}/publish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminArticleDto>(res);
  void triggerPublicRevalidation(["articles"]);
  return data;
}

export async function unpublishAdminArticle(
  accessToken: string,
  id: string
): Promise<AdminArticleDto> {
  const res = await fetch(
    getApiUrl(`/articles/${encodeURIComponent(id)}/unpublish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminArticleDto>(res);
  void triggerPublicRevalidation(["articles"]);
  return data;
}

export async function deleteAdminArticle(
  accessToken: string,
  id: string
): Promise<void> {
  const res = await fetch(getApiUrl(`/articles/${encodeURIComponent(id)}`), {
    method: "DELETE",
    headers: authHeaders(accessToken),
  });
  await parseApiResponse<{ deleted: boolean }>(res);
  void triggerPublicRevalidation(["articles"]);
}
