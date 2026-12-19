import Link from "next/link";
import { Bell, Calendar, ExternalLink } from "lucide-react";
import type { ExamUpdatePreview } from "@/types/content";

interface UpdateCardProps {
  update: ExamUpdatePreview;
}

export function UpdateCard({ update }: UpdateCardProps) {
  return (
    <article className="flex flex-col justify-between gap-4 border border-kardashev-black/10 bg-kardashev-offwhite p-6 transition-colors hover:border-kardashev-black/30 sm:flex-row sm:items-center">
      <div className="max-w-2xl">
        <div className="flex flex-wrap items-center gap-3 text-xs text-[#595959]">
          <span className="inline-flex items-center gap-1 bg-kardashev-black px-2 py-0.5 font-medium uppercase tracking-wider text-kardashev-white">
            <Bell className="h-3 w-3" aria-hidden="true" />
            {update.organization}
          </span>
          {update.category && (
            <span className="border border-kardashev-black/15 bg-kardashev-white px-2 py-0.5 font-medium text-kardashev-black">
              {update.category}
            </span>
          )}
          {update.isExpired && (
            <span className="border border-kardashev-black/30 bg-kardashev-white px-2 py-0.5 font-medium uppercase tracking-wider text-kardashev-black">
              Expired
            </span>
          )}
          <span>{update.publishedAt}</span>
          {update.deadline && (
            <span className="inline-flex items-center gap-1 text-kardashev-black">
              <Calendar className="h-3 w-3" aria-hidden="true" />
              {update.deadline}
            </span>
          )}
        </div>

        <h3 className="mt-3 font-display text-lg font-semibold leading-snug tracking-tight text-kardashev-black">
          <Link href={`/updates/${update.slug}`} className="hover:underline">
            {update.title}
          </Link>
        </h3>
        {update.summary && (
          <p className="mt-2 text-sm leading-relaxed text-[#595959]">
            {update.summary}
          </p>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-4">
        <Link
          href={`/updates/${update.slug}`}
          className="text-sm font-medium text-kardashev-black underline-offset-4 hover:underline"
        >
          Details
        </Link>
        {update.officialUrl && (
          <a
            href={update.officialUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 border border-kardashev-black/20 bg-kardashev-white px-3 py-1.5 text-xs font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
          >
            <span>Official Source</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        )}
      </div>
    </article>
  );
}
