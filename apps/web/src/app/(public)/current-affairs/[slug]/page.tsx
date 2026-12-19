import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/cards/article-card";
import { ArticleDetailBody } from "@/components/current-affairs/article-detail-body";
import { ArticleShareBar } from "@/components/current-affairs/article-share-bar";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionHeading } from "@/components/layout/section-heading";
import {
  getArticleBySlug,
  getRelatedArticles,
  PLACEHOLDER_CURRENT_AFFAIRS,
} from "@/data/current-affairs-placeholders";

interface ArticleDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PLACEHOLDER_CURRENT_AFFAIRS.map((article) => ({
    slug: article.slug,
  }));
}

export async function generateMetadata({
  params,
}: ArticleDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = getArticleBySlug(slug);
  if (!article) {
    return { title: "Article Not Found" };
  }
  return {
    title: article.title,
    description: article.excerpt,
  };
}

export default async function ArticleDetailPage({
  params,
}: ArticleDetailPageProps) {
  const { slug } = await params;
  const article = getArticleBySlug(slug);

  if (!article) {
    notFound();
  }

  const related = getRelatedArticles(article.slug, article.category);

  return (
    <>
      <article className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Current Affairs", href: "/current-affairs" },
              {
                label: article.category,
                href: `/current-affairs?category=${encodeURIComponent(article.category)}`,
              },
              { label: article.title },
            ]}
          />

          <header className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#595959]">
              <span className="bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white">
                {article.category}
              </span>
              <span>{article.publishedAt}</span>
            </div>

            <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-kardashev-black sm:text-4xl md:text-5xl">
              {article.title}
            </h1>
          </header>

          <div className="mt-8">
            <ArticleShareBar title={article.title} />
          </div>

          <div className="mt-10">
            <ArticleDetailBody article={article} />
          </div>

          <div className="mt-12">
            <ArticleShareBar title={article.title} />
          </div>
        </div>
      </article>

      <section className="bg-kardashev-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <SectionHeading
            eyebrow="Continue Reading"
            title="Related Articles"
            actionLabel="All Current Affairs"
            actionHref="/current-affairs"
          />

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <ArticleCard key={item.slug} article={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
