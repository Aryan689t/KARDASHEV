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
  AdminUpdateDto,
  PublishedUpdateDetailDto,
  PublishedUpdateSummaryDto,
} from "@/types/updates";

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

export async function listPublicUpdateCategories(): Promise<
  ArticleCategoryDto[]
> {
  const res = await fetch(
    getApiUrl("/categories?contentType=update"),
    buildPublicFetchOptions("categories", undefined, CATEGORIES_REVALIDATE_SECONDS)
  );
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function listPublishedUpdates(
  params: {
    page?: number;
    limit?: number;
    category?: string;
    q?: string;
    sort?: "latest" | "older";
  },
  cacheOptions?: PublicCacheOptions
): Promise<PaginatedResult<PublishedUpdateSummaryDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.sort) sp.set("sort", params.sort);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/updates?${qs}` : "/updates"),
    buildPublicFetchOptions("updates", cacheOptions)
  );
  return parseApiResponse<PaginatedResult<PublishedUpdateSummaryDto>>(res);
}

export async function getPublishedUpdateBySlug(
  slug: string,
  cacheOptions?: PublicCacheOptions
): Promise<PublishedUpdateDetailDto | null> {
  const res = await fetch(
    getApiUrl(`/updates/${encodeURIComponent(slug)}`),
    buildPublicFetchOptions("updates", cacheOptions)
  );
  if (res.status === 404) {
    return null;
  }
  return parseApiResponse<PublishedUpdateDetailDto>(res);
}

export async function listAdminUpdateCategories(
  accessToken: string
): Promise<ArticleCategoryDto[]> {
  const res = await fetch(getApiUrl("/categories/admin?contentType=update"), {
    headers: authHeaders(accessToken),
    cache: "no-store",
  });
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function createAdminUpdateCategory(
  accessToken: string,
  input: { name: string; slug: string }
): Promise<ArticleCategoryDto> {
  const res = await fetch(getApiUrl("/categories"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({
      name: input.name,
      slug: input.slug,
      contentType: "update",
    }),
  });
  const data = await parseApiResponse<ArticleCategoryDto>(res);
  void triggerPublicRevalidation(["categories"]);
  return data;
}

export async function listAdminUpdates(
  accessToken: string,
  params: {
    page?: number;
    limit?: number;
    status?: PublishStatus;
    categoryId?: string;
    q?: string;
    deletedView?: "active" | "archived" | "all";
  }
): Promise<PaginatedResult<AdminUpdateDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.status) sp.set("status", params.status);
  if (params.categoryId) sp.set("categoryId", params.categoryId);
  if (params.q) sp.set("q", params.q);
  if (params.deletedView) sp.set("deletedView", params.deletedView);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/updates/admin?${qs}` : "/updates/admin"),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<PaginatedResult<AdminUpdateDto>>(res);
}

export async function getAdminUpdateById(
  accessToken: string,
  id: string
): Promise<AdminUpdateDto> {
  const res = await fetch(
    getApiUrl(`/updates/admin/${encodeURIComponent(id)}`),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<AdminUpdateDto>(res);
}

export interface UpsertUpdatePayload {
  title: string;
  slug: string;
  description?: string | null;
  organization?: string | null;
  officialUrl?: string | null;
  notificationDate?: string | null;
  deadline?: string | null;
  categoryIds: string[];
}

export async function createAdminUpdate(
  accessToken: string,
  payload: UpsertUpdatePayload
): Promise<AdminUpdateDto> {
  const res = await fetch(getApiUrl("/updates"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  return parseApiResponse<AdminUpdateDto>(res);
}

export async function updateAdminUpdate(
  accessToken: string,
  id: string,
  payload: Partial<UpsertUpdatePayload>
): Promise<AdminUpdateDto> {
  const res = await fetch(getApiUrl(`/updates/${encodeURIComponent(id)}`), {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  const data = await parseApiResponse<AdminUpdateDto>(res);
  void triggerPublicRevalidation(["updates"]);
  return data;
}

export async function publishAdminUpdate(
  accessToken: string,
  id: string
): Promise<AdminUpdateDto> {
  const res = await fetch(
    getApiUrl(`/updates/${encodeURIComponent(id)}/publish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminUpdateDto>(res);
  void triggerPublicRevalidation(["updates"]);
  return data;
}

export async function unpublishAdminUpdate(
  accessToken: string,
  id: string
): Promise<AdminUpdateDto> {
  const res = await fetch(
    getApiUrl(`/updates/${encodeURIComponent(id)}/unpublish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminUpdateDto>(res);
  void triggerPublicRevalidation(["updates"]);
  return data;
}

export async function deleteAdminUpdate(
  accessToken: string,
  id: string
): Promise<void> {
  const res = await fetch(getApiUrl(`/updates/${encodeURIComponent(id)}`), {
    method: "DELETE",
    headers: authHeaders(accessToken),
  });
  await parseApiResponse<{ deleted: boolean }>(res);
  void triggerPublicRevalidation(["updates"]);
}
