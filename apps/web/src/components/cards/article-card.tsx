import Link from "next/link";
import { ArrowRight, Newspaper } from "lucide-react";
import type { ArticlePreview } from "@/types/content";

interface ArticleCardProps {
  article: ArticlePreview;
}

export function ArticleCard({ article }: ArticleCardProps) {
  return (
    <article className="group flex flex-col justify-between border border-kardashev-black/10 bg-kardashev-white transition-colors hover:border-kardashev-black/30">
      <div>
        <div className="flex aspect-[16/9] items-center justify-between border-b border-kardashev-black/10 bg-kardashev-offwhite p-5">
          <span className="text-xs font-medium uppercase tracking-wider text-[#595959]">
            {article.category}
          </span>
          <Newspaper
            className="h-5 w-5 text-kardashev-black/30"
            aria-hidden="true"
          />
        </div>

        <div className="p-6">
          <p className="text-xs text-[#595959]">{article.publishedAt}</p>
          <h3 className="mt-2 font-display text-xl font-semibold leading-snug tracking-tight text-kardashev-black">
            <Link
              href={`/current-affairs/${article.slug}`}
              className="hover:underline"
            >
              {article.title}
            </Link>
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-[#595959]">
            {article.excerpt}
          </p>
        </div>
      </div>

      <div className="border-t border-kardashev-black/10 px-6 py-4">
        <Link
          href={`/current-affairs/${article.slug}`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-kardashev-black transition-colors group-hover:text-kardashev-grey"
        >
          <span>Read More</span>
          <ArrowRight
            className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      </div>
    </article>
  );
}
