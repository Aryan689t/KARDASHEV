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
  AdminResourceDto,
  PublishedResourceDetailDto,
  PublishedResourceSummaryDto,
  ResourceFileType,
  ResourceVersionDto,
  UploadedPdfDto,
} from "@/types/resources";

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

export async function listPublicResourceCategories(): Promise<
  ArticleCategoryDto[]
> {
  const res = await fetch(
    getApiUrl("/categories?contentType=resource"),
    buildPublicFetchOptions("categories", undefined, CATEGORIES_REVALIDATE_SECONDS)
  );
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function listPublishedResources(
  params: {
    page?: number;
    limit?: number;
    category?: string;
    fileType?: ResourceFileType;
    q?: string;
    sort?: "latest" | "older";
  },
  cacheOptions?: PublicCacheOptions
): Promise<PaginatedResult<PublishedResourceSummaryDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.category) sp.set("category", params.category);
  if (params.fileType) sp.set("fileType", params.fileType);
  if (params.q) sp.set("q", params.q);
  if (params.sort) sp.set("sort", params.sort);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/resources?${qs}` : "/resources"),
    buildPublicFetchOptions("resources", cacheOptions)
  );
  return parseApiResponse<PaginatedResult<PublishedResourceSummaryDto>>(res);
}

export async function getPublishedResourceBySlug(
  slug: string,
  cacheOptions?: PublicCacheOptions
): Promise<PublishedResourceDetailDto | null> {
  const res = await fetch(
    getApiUrl(`/resources/${encodeURIComponent(slug)}`),
    buildPublicFetchOptions("resources", cacheOptions)
  );
  if (res.status === 404) {
    return null;
  }
  return parseApiResponse<PublishedResourceDetailDto>(res);
}

export async function listAdminResourceCategories(
  accessToken: string
): Promise<ArticleCategoryDto[]> {
  const res = await fetch(
    getApiUrl("/categories/admin?contentType=resource"),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<ArticleCategoryDto[]>(res);
}

export async function createAdminResourceCategory(
  accessToken: string,
  input: { name: string; slug: string }
): Promise<ArticleCategoryDto> {
  const res = await fetch(getApiUrl("/categories"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify({
      name: input.name,
      slug: input.slug,
      contentType: "resource",
    }),
  });
  const data = await parseApiResponse<ArticleCategoryDto>(res);
  void triggerPublicRevalidation(["categories"]);
  return data;
}

export async function listAdminResources(
  accessToken: string,
  params: {
    page?: number;
    limit?: number;
    status?: PublishStatus;
    categoryId?: string;
    fileType?: ResourceFileType;
    q?: string;
    deletedView?: "active" | "archived" | "all";
  }
): Promise<PaginatedResult<AdminResourceDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.status) sp.set("status", params.status);
  if (params.categoryId) sp.set("categoryId", params.categoryId);
  if (params.fileType) sp.set("fileType", params.fileType);
  if (params.q) sp.set("q", params.q);
  if (params.deletedView) sp.set("deletedView", params.deletedView);

  const qs = sp.toString();
  const res = await fetch(
    getApiUrl(qs ? `/resources/admin?${qs}` : "/resources/admin"),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<PaginatedResult<AdminResourceDto>>(res);
}

export async function getAdminResourceById(
  accessToken: string,
  id: string
): Promise<AdminResourceDto> {
  const res = await fetch(
    getApiUrl(`/resources/admin/${encodeURIComponent(id)}`),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  return parseApiResponse<AdminResourceDto>(res);
}

export interface UpsertResourcePayload {
  title: string;
  slug: string;
  description: string | null;
  filePath: string;
  fileName?: string;
  fileType: ResourceFileType;
  fileSize?: number;
  sha256Checksum?: string;
  categoryIds: string[];
}

export async function uploadAdminResourcePdf(
  accessToken: string,
  file: File
): Promise<UploadedPdfDto> {
  const formData = new FormData();
  formData.append("file", file);

  const res = await fetch(getApiUrl("/resources/upload"), {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
    body: formData,
  });
  return parseApiResponse<UploadedPdfDto>(res);
}

export async function createAdminResource(
  accessToken: string,
  payload: UpsertResourcePayload
): Promise<AdminResourceDto> {
  const res = await fetch(getApiUrl("/resources"), {
    method: "POST",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  return parseApiResponse<AdminResourceDto>(res);
}

export async function updateAdminResource(
  accessToken: string,
  id: string,
  payload: Partial<UpsertResourcePayload>
): Promise<AdminResourceDto> {
  const res = await fetch(getApiUrl(`/resources/${encodeURIComponent(id)}`), {
    method: "PATCH",
    headers: authHeaders(accessToken),
    body: JSON.stringify(payload),
  });
  const data = await parseApiResponse<AdminResourceDto>(res);
  void triggerPublicRevalidation(["resources"]);
  return data;
}

export async function publishAdminResource(
  accessToken: string,
  id: string
): Promise<AdminResourceDto> {
  const res = await fetch(
    getApiUrl(`/resources/${encodeURIComponent(id)}/publish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminResourceDto>(res);
  void triggerPublicRevalidation(["resources"]);
  return data;
}

export async function unpublishAdminResource(
  accessToken: string,
  id: string
): Promise<AdminResourceDto> {
  const res = await fetch(
    getApiUrl(`/resources/${encodeURIComponent(id)}/unpublish`),
    {
      method: "PATCH",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminResourceDto>(res);
  void triggerPublicRevalidation(["resources"]);
  return data;
}

export async function deleteAdminResource(
  accessToken: string,
  id: string
): Promise<void> {
  const res = await fetch(getApiUrl(`/resources/${encodeURIComponent(id)}`), {
    method: "DELETE",
    headers: authHeaders(accessToken),
  });
  await parseApiResponse<{ deleted: boolean }>(res);
  void triggerPublicRevalidation(["resources"]);
}

export async function restoreAdminResource(
  accessToken: string,
  id: string
): Promise<AdminResourceDto> {
  const res = await fetch(
    getApiUrl(`/resources/${encodeURIComponent(id)}/restore`),
    {
      method: "POST",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminResourceDto>(res);
  void triggerPublicRevalidation(["resources"]);
  return data;
}

export async function permanentDeleteAdminResource(
  accessToken: string,
  id: string
): Promise<void> {
  const res = await fetch(
    getApiUrl(`/resources/${encodeURIComponent(id)}/permanent`),
    {
      method: "DELETE",
      headers: authHeaders(accessToken),
    }
  );
  await parseApiResponse<{ permanentlyDeleted: boolean }>(res);
  void triggerPublicRevalidation(["resources"]);
}

export async function listAdminResourceVersions(
  accessToken: string,
  resourceId: string
): Promise<ResourceVersionDto[]> {
  const res = await fetch(
    getApiUrl(`/resources/${encodeURIComponent(resourceId)}/versions`),
    {
      headers: authHeaders(accessToken),
      cache: "no-store",
    }
  );
  const data = await parseApiResponse<{ items: ResourceVersionDto[] }>(res);
  return data.items;
}

export async function restoreAdminResourceVersion(
  accessToken: string,
  resourceId: string,
  versionId: string
): Promise<AdminResourceDto> {
  const res = await fetch(
    getApiUrl(
      `/resources/${encodeURIComponent(resourceId)}/versions/${encodeURIComponent(versionId)}/restore`
    ),
    {
      method: "POST",
      headers: authHeaders(accessToken),
    }
  );
  const data = await parseApiResponse<AdminResourceDto>(res);
  void triggerPublicRevalidation(["resources"]);
  return data;
}
