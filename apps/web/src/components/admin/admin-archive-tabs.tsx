"use client";

import type { DeletedViewMode } from "@/services/archival.service";

interface AdminArchiveTabsProps {
  value: DeletedViewMode;
  onChange: (next: DeletedViewMode) => void;
}

export function AdminArchiveTabs({ value, onChange }: AdminArchiveTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Content archival view"
      className="inline-flex border border-kardashev-black/20 bg-kardashev-white"
    >
      <button
        type="button"
        role="tab"
        aria-selected={value === "active"}
        onClick={() => onChange("active")}
        className={`px-3 py-1.5 text-xs font-medium transition-colors ${
          value === "active"
            ? "bg-kardashev-black text-kardashev-white"
            : "text-[#595959] hover:text-kardashev-black"
        }`}
      >
        Active
      </button>
      <button
        type="button"
        role="tab"
        aria-selected={value === "archived"}
        onClick={() => onChange("archived")}
        className={`border-l border-kardashev-black/20 px-3 py-1.5 text-xs font-medium transition-colors ${
          value === "archived"
            ? "bg-kardashev-black text-kardashev-white"
            : "text-[#595959] hover:text-kardashev-black"
        }`}
      >
        Archived / Trash
      </button>
    </div>
  );
}
