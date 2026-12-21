import { getApiUrl } from "@/services/api-client";
import type { PaginatedResult } from "@/types/articles";

export type EnquiryStatus = "new" | "in_progress" | "resolved" | "archived";

export interface SubmitEnquiryPayload {
  name: string;
  email: string;
  subject: string;
  message: string;
  website?: string;
}

export interface AdminEnquiryDto {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string | null;
  message: string;
  status: EnquiryStatus;
  createdAt: string;
  updatedAt: string;
}

interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: { code?: string; message?: string };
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

export async function submitPublicEnquiry(
  payload: SubmitEnquiryPayload
): Promise<{ accepted: boolean; id?: string }> {
  const res = await fetch(getApiUrl("/enquiries"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  return parseJson<{ accepted: boolean; id?: string }>(res);
}

export async function listAdminEnquiries(
  accessToken: string,
  params: {
    page?: number;
    limit?: number;
    status?: EnquiryStatus;
    q?: string;
  }
): Promise<PaginatedResult<AdminEnquiryDto>> {
  const sp = new URLSearchParams();
  if (params.page) sp.set("page", String(params.page));
  if (params.limit) sp.set("limit", String(params.limit));
  if (params.status) sp.set("status", params.status);
  if (params.q) sp.set("q", params.q);
  const qs = sp.toString();

  const res = await fetch(
    getApiUrl(qs ? `/enquiries/admin?${qs}` : "/enquiries/admin"),
    {
      headers: { Authorization: `Bearer ${accessToken}` },
      cache: "no-store",
    }
  );
  return parseJson<PaginatedResult<AdminEnquiryDto>>(res);
}

export async function updateAdminEnquiryStatus(
  accessToken: string,
  id: string,
  status: EnquiryStatus
): Promise<AdminEnquiryDto> {
  const res = await fetch(
    getApiUrl(`/enquiries/${encodeURIComponent(id)}/status`),
    {
      method: "PATCH",
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ status }),
    }
  );
  return parseJson<AdminEnquiryDto>(res);
}
