import { ArticleCard } from "@/components/cards/article-card";
import { SectionHeading } from "@/components/layout/section-heading";
import { PLACEHOLDER_ARTICLES } from "@/data/home-placeholders";

export function CurrentAffairsSection() {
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

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PLACEHOLDER_ARTICLES.map((article) => (
            <ArticleCard key={article.slug} article={article} />
          ))}
        </div>
      </div>
    </section>
  );
}
