"use client";

import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import {
  listAdminEnquiries,
  updateAdminEnquiryStatus,
  type AdminEnquiryDto,
  type EnquiryStatus,
} from "@/services/enquiries.service";
import type { PaginationMeta } from "@/types/articles";

const STATUS_OPTIONS: Array<{ value: EnquiryStatus; label: string }> = [
  { value: "new", label: "New" },
  { value: "in_progress", label: "In Progress" },
  { value: "resolved", label: "Resolved" },
  { value: "archived", label: "Archived" },
];

export function AdminEnquiriesManager() {
  const [enquiries, setEnquiries] = useState<AdminEnquiryDto[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [statusFilter, setStatusFilter] = useState<EnquiryStatus | "">("");
  const [searchInput, setSearchInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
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

  const fetchEnquiries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const res = await listAdminEnquiries(token, {
        page,
        limit: 10,
        status: statusFilter || undefined,
        q: searchQuery || undefined,
      });
      setEnquiries(res.items);
      setPagination(res.pagination);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to load enquiries."
      );
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter, searchQuery]);

  useEffect(() => {
    void fetchEnquiries();
  }, [fetchEnquiries]);

  async function handleStatusChange(
    enquiry: AdminEnquiryDto,
    nextStatus: EnquiryStatus
  ) {
    if (nextStatus === enquiry.status) return;
    setBusyId(enquiry.id);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const updated = await updateAdminEnquiryStatus(
        token,
        enquiry.id,
        nextStatus
      );
      setEnquiries((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      );
      setFeedback(
        `Updated enquiry from "${enquiry.name}" to "${nextStatus}".`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to update enquiry status."
      );
    } finally {
      setBusyId(null);
    }
  }

  function handleSearchSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPage(1);
    setSearchQuery(searchInput.trim());
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-kardashev-black/10 pb-6">
        <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
          Student Enquiries
        </h1>
        <p className="mt-1 text-sm text-[#595959]">
          Review and triage enquiries submitted through the public Contact page.
        </p>
      </div>

      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <form onSubmit={handleSearchSubmit} className="flex gap-2">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#595959]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, email, subject..."
              aria-label="Search enquiries"
              className="h-10 w-64 border border-kardashev-black/20 bg-kardashev-white pl-9 pr-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
            />
          </div>
          <Button type="submit" variant="outline" size="default">
            Search
          </Button>
        </form>

        <select
          aria-label="Filter enquiries by status"
          value={statusFilter}
          onChange={(e) => {
            setPage(1);
            setStatusFilter(e.target.value as EnquiryStatus | "");
          }}
          className="h-10 border border-kardashev-black/20 bg-kardashev-white px-3 text-sm text-kardashev-black focus:border-kardashev-black focus:outline-none"
        >
          <option value="">All Statuses</option>
          {STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div
          role="alert"
          className="border border-red-700 bg-red-50 p-4 text-sm text-red-800"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="border border-kardashev-black bg-kardashev-offwhite p-4 text-sm text-kardashev-black"
        >
          {feedback}
        </div>
      )}

      {loading ? (
        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center text-sm text-[#595959]">
          Loading enquiries...
        </div>
      ) : enquiries.length === 0 ? (
        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-10 text-center">
          <p className="font-display text-base font-semibold text-kardashev-black">
            No enquiries found
          </p>
          <p className="mt-1 text-sm text-[#595959]">
            Submitted enquiries will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {enquiries.map((item) => {
            const isBusy = busyId === item.id;
            return (
              <div
                key={item.id}
                className="border border-kardashev-black/15 bg-kardashev-white p-5"
              >
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <h2 className="font-display text-base font-semibold text-kardashev-black">
                      {item.subject || "General Enquiry"}
                    </h2>
                    <p className="mt-1 text-xs text-[#595959]">
                      From{" "}
                      <span className="font-medium text-kardashev-black">
                        {item.name}
                      </span>{" "}
                      ({item.email})
                      {item.phone ? ` · ${item.phone}` : ""} ·{" "}
                      {new Date(item.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>

                  <div className="flex items-center gap-2">
                    <label
                      htmlFor={`status-${item.id}`}
                      className="text-xs font-medium text-[#595959]"
                    >
                      Status:
                    </label>
                    <select
                      id={`status-${item.id}`}
                      value={item.status}
                      disabled={isBusy}
                      onChange={(e) =>
                        void handleStatusChange(
                          item,
                          e.target.value as EnquiryStatus
                        )
                      }
                      className="h-9 border border-kardashev-black/20 bg-kardashev-white px-2.5 text-xs font-medium text-kardashev-black focus:border-kardashev-black focus:outline-none"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <p className="mt-3 whitespace-pre-wrap border-t border-kardashev-black/10 pt-3 text-sm leading-relaxed text-kardashev-black">
                  {item.message}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {pagination.totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-[#595959]">
          <span>
            Page {pagination.page} of {pagination.totalPages} (
            {pagination.total} total)
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={page >= pagination.totalPages}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
