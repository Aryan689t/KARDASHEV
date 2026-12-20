import { getApiUrl } from "@/services/api-client";

export type DeletedViewMode = "active" | "archived" | "all";

export type CmsResourceBase =
  | "/articles"
  | "/resources"
  | "/videos"
  | "/updates"
  | "/questions"
  | "/quizzes";

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { message?: string };
}

async function parseJson<T>(res: Response): Promise<T> {
  const json = (await res.json()) as ApiResponse<T>;
  if (!res.ok || !json.success || json.data === undefined) {
    throw new Error(
      json.error?.message ?? `Request failed with status ${res.status}`
    );
  }
  return json.data;
}

export async function restoreCmsItem<T>(
  basePath: CmsResourceBase,
  accessToken: string,
  id: string
): Promise<T> {
  const res = await fetch(
    getApiUrl(`${basePath}/${encodeURIComponent(id)}/restore`),
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );
  return parseJson<T>(res);
}

export async function permanentDeleteCmsItem(
  basePath: CmsResourceBase,
  accessToken: string,
  id: string
): Promise<void> {
  const res = await fetch(
    getApiUrl(`${basePath}/${encodeURIComponent(id)}/permanent`),
    {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
    }
  );
  await parseJson<{ permanentlyDeleted: boolean }>(res);
}
