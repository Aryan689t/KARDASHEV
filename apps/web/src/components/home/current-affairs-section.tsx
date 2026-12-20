import { ArticleCard } from "@/components/cards/article-card";
import { SectionHeading } from "@/components/layout/section-heading";
import type { ArticlePreview } from "@/types/content";

interface CurrentAffairsSectionProps {
  items: ArticlePreview[];
  unavailable: boolean;
}

export function CurrentAffairsSection({
  items,
  unavailable,
}: CurrentAffairsSectionProps) {
  return (
    <section className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <SectionHeading
          eyebrow="Daily & Weekly Analysis"
          title="Latest Current Affairs"
          description="Structured news analysis mapped to UPSC Prelims and Mains General Studies papers."
          actionLabel="View all articles"
          actionHref="/current-affairs"
        />

        {unavailable ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-white p-8 text-center text-sm text-[#595959]">
            Current affairs articles are temporarily unavailable. Please visit
            the Current Affairs page to retry.
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-white p-8 text-center text-sm text-[#595959]">
            No published current affairs articles yet.
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((article) => (
              <ArticleCard key={article.slug} article={article} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
