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
  AdminVideoDto,
  PublishedVideoDetailDto,
  PublishedVideoSummaryDto,
  YouTubeSyncResultDto,
} from "@/types/videos";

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

export async function listPublicVideoCategories(): Promise<
  ArticleCategoryDto[]
> {
  const res = await fetch(
    getApiUrl("/categories?contentType=video"),
    buildPublicFetchOptions("categories", undefined, CATEGORIES_REVALIDATE_SECONDS)
  );
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function listPublishedVideos(
  params: {
    page?: number;
    limit?: number;
    category?: string;
    q?: string;
    sort?: "latest" | "older";
  },
  cacheOptions?: PublicCacheOptions
): Promise<PaginatedResult<PublishedVideoSummaryDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.sort) sp.set("sort", params.sort);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/videos?${qs}` : "/videos"),
    buildPublicFetchOptions("videos", cacheOptions)
  );
  return parseApiResponse<PaginatedResult<PublishedVideoSummaryDto>>(res);
}

export async function getPublishedVideoBySlug(
  slug: string,
  cacheOptions?: PublicCacheOptions
): Promise<PublishedVideoDetailDto | null> {
  const res = await fetch(
    getApiUrl(`/videos/${encodeURIComponent(slug)}`),
    buildPublicFetchOptions("videos", cacheOptions)
  );
  if (res.status === 404) {
    return null;
  }
  return parseApiResponse<PublishedVideoDetailDto>(res);
}

export async function listAdminVideoCategories(
  accessToken: string
): Promise<ArticleCategoryDto[]> {
  const res = await fetch(getApiUrl("/categories/admin?contentType=video"), {
    headers: authHeaders(accessToken),
    cache: "no-store",
  });
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function createAdminVideoCategory(
  accessToken: string,
  input: { name: string; slug: string }
): Promise<ArticleCategoryDto> {
  const res = await fetch(getApiUrl("/categories"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({
      name: input.name,
      slug: input.slug,
      contentType: "video",
    }),
  });
  const data = await parseApiResponse<ArticleCategoryDto>(res);
  void triggerPublicRevalidation(["categories"]);
  return data;
}

export async function listAdminVideos(
  accessToken: string,
  params: {
    page?: number;
    limit?: number;
    status?: PublishStatus;
    categoryId?: string;
    q?: string;
    deletedView?: "active" | "archived" | "all";
  }
): Promise<PaginatedResult<AdminVideoDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.status) sp.set("status", params.status);
  if (params.categoryId) sp.set("categoryId", params.categoryId);
  if (params.q) sp.set("q", params.q);
  if (params.deletedView) sp.set("deletedView", params.deletedView);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/videos/admin?${qs}` : "/videos/admin"),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<PaginatedResult<AdminVideoDto>>(res);
}

export async function getAdminVideoById(
  accessToken: string,
  id: string
): Promise<AdminVideoDto> {
  const res = await fetch(
    getApiUrl(`/videos/admin/${encodeURIComponent(id)}`),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<AdminVideoDto>(res);
}

export interface UpsertVideoPayload {
  title: string;
  slug: string;
  description: string | null;
  youtubeVideoId: string;
  thumbnailUrl: string | null;
  categoryIds: string[];
}

export async function createAdminVideo(
  accessToken: string,
  payload: UpsertVideoPayload
): Promise<AdminVideoDto> {
  const res = await fetch(getApiUrl("/videos"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  return parseApiResponse<AdminVideoDto>(res);
}

export async function updateAdminVideo(
  accessToken: string,
  id: string,
  payload: Partial<UpsertVideoPayload>
): Promise<AdminVideoDto> {
  const res = await fetch(getApiUrl(`/videos/${encodeURIComponent(id)}`), {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  const data = await parseApiResponse<AdminVideoDto>(res);
  void triggerPublicRevalidation(["videos"]);
  return data;
}

export async function publishAdminVideo(
  accessToken: string,
  id: string
): Promise<AdminVideoDto> {
  const res = await fetch(
    getApiUrl(`/videos/${encodeURIComponent(id)}/publish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminVideoDto>(res);
  void triggerPublicRevalidation(["videos"]);
  return data;
}

export async function unpublishAdminVideo(
  accessToken: string,
  id: string
): Promise<AdminVideoDto> {
  const res = await fetch(
    getApiUrl(`/videos/${encodeURIComponent(id)}/unpublish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminVideoDto>(res);
  void triggerPublicRevalidation(["videos"]);
  return data;
}

export async function deleteAdminVideo(
  accessToken: string,
  id: string
): Promise<void> {
  const res = await fetch(getApiUrl(`/videos/${encodeURIComponent(id)}`), {
    method: "DELETE",
    headers: authHeaders(accessToken),
  });
  await parseApiResponse<{ deleted: boolean }>(res);
  void triggerPublicRevalidation(["videos"]);
}

export async function syncAdminYouTubeVideos(
  accessToken: string
): Promise<YouTubeSyncResultDto> {
  const res = await fetch(getApiUrl("/videos/sync-youtube"), {
    method: "POST",
    headers: authHeaders(accessToken),
  });
  return parseApiResponse<YouTubeSyncResultDto>(res);
}
