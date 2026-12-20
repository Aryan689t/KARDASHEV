import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleCard } from "@/components/cards/article-card";
import { ArticleShareBar } from "@/components/current-affairs/article-share-bar";
import { TiptapRenderer } from "@/components/current-affairs/tiptap-renderer";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionHeading } from "@/components/layout/section-heading";
import {
  getPublishedArticleBySlug,
  listPublishedArticles,
} from "@/services/articles.service";
import type { ArticlePreview } from "@/types/content";

export const dynamic = "force-dynamic";

interface ArticleDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: ArticleDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const article = await getPublishedArticleBySlug(slug);
    if (!article) {
      return { title: "Article Not Found" };
    }
    return {
      title: article.title,
      description: article.excerpt ?? undefined,
      openGraph: {
        title: article.title,
        description: article.excerpt ?? undefined,
        type: "article",
        ...(article.featuredImageUrl
          ? { images: [{ url: article.featuredImageUrl }] }
          : {}),
      },
    };
  } catch {
    return { title: "Current Affairs" };
  }
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Published";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default async function ArticleDetailPage({
  params,
}: ArticleDetailPageProps) {
  const { slug } = await params;

  let article = null;
  try {
    article = await getPublishedArticleBySlug(slug);
  } catch {
    article = null;
  }

  if (!article) {
    notFound();
  }

  const primaryCategory = article.categories[0]?.category;
  const publishedLabel = formatDate(article.publishedAt);

  let relatedCards: ArticlePreview[] = [];
  try {
    const relatedRes = await listPublishedArticles({
      category: primaryCategory?.slug,
      limit: 4,
      sort: "latest",
    });
    relatedCards = relatedRes.items
      .filter((item) => item.slug !== article.slug)
      .slice(0, 3)
      .map((item) => ({
        slug: item.slug,
        title: item.title,
        category: item.categories[0]?.category.name ?? "Current Affairs",
        publishedAt: formatDate(item.publishedAt),
        excerpt: item.excerpt ?? "",
      }));
  } catch {
    relatedCards = [];
  }

  return (
    <>
      <article className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-4xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Current Affairs", href: "/current-affairs" },
              ...(primaryCategory
                ? [
                    {
                      label: primaryCategory.name,
                      href: `/current-affairs?category=${encodeURIComponent(primaryCategory.slug)}`,
                    },
                  ]
                : []),
              { label: article.title },
            ]}
          />

          <header className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#595959]">
              {article.categories.map(({ category }) => (
                <span
                  key={category.id}
                  className="bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white"
                >
                  {category.name}
                </span>
              ))}
              <span>{publishedLabel}</span>
              <span>• By {article.author.fullName}</span>
            </div>

            <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-kardashev-black sm:text-4xl md:text-5xl">
              {article.title}
            </h1>

            {article.excerpt && (
              <p className="border-l-2 border-kardashev-black pl-5 font-serif text-xl leading-relaxed text-kardashev-black">
                {article.excerpt}
              </p>
            )}
          </header>

          <div className="mt-8">
            <ArticleShareBar title={article.title} />
          </div>

          {article.featuredImageUrl && (
            <div className="mt-8 overflow-hidden border border-kardashev-black/15 bg-kardashev-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={article.featuredImageUrl}
                alt={article.title}
                className="max-h-[460px] w-full object-cover"
              />
            </div>
          )}

          <div className="mt-10">
            <TiptapRenderer document={article.content} />
          </div>

          <div className="mt-12">
            <ArticleShareBar title={article.title} />
          </div>
        </div>
      </article>

      {relatedCards.length > 0 && (
        <section className="bg-kardashev-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
            <SectionHeading
              eyebrow="Continue Reading"
              title="Related Articles"
              actionLabel="All Current Affairs"
              actionHref="/current-affairs"
            />

            <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedCards.map((item) => (
                <ArticleCard key={item.slug} article={item} />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
