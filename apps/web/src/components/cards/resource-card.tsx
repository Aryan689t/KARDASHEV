import Link from "next/link";
import { ArrowDownToLine, ArrowRight, FileText } from "lucide-react";
import type { ResourcePreview } from "@/types/content";

interface ResourceCardProps {
  resource: ResourcePreview;
}

export function ResourceCard({ resource }: ResourceCardProps) {
  return (
    <article className="group flex flex-col justify-between border border-kardashev-black/10 bg-kardashev-white p-6 transition-colors hover:border-kardashev-black/30">
      <div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium uppercase tracking-wider text-[#595959]">
            {resource.subject}
          </span>
          <span className="inline-flex items-center gap-1 border border-kardashev-black/15 bg-kardashev-offwhite px-2 py-0.5 text-xs font-medium text-kardashev-black">
            <FileText className="h-3 w-3" aria-hidden="true" />
            {resource.format}
          </span>
        </div>

        <h3 className="mt-4 font-display text-lg font-semibold leading-snug tracking-tight text-kardashev-black">
          <Link
            href={`/study-resources/${resource.slug}`}
            className="hover:underline"
          >
            {resource.title}
          </Link>
        </h3>

        <p className="mt-2.5 text-sm leading-relaxed text-[#595959]">
          {resource.description}
        </p>
      </div>

      <div className="mt-6 border-t border-kardashev-black/10 pt-4">
        <Link
          href={`/study-resources/${resource.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-kardashev-black transition-colors group-hover:text-[#595959]"
        >
          {resource.fileUrl ? (
            <>
              <ArrowDownToLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View or Download</span>
            </>
          ) : (
            <>
              <span>View Details</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </>
          )}
        </Link>
      </div>
    </article>
  );
}
