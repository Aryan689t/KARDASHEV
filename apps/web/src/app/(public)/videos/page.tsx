import type { Metadata } from "next";
import Link from "next/link";
import { VideoCard } from "@/components/cards/video-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { LazyYouTubeEmbed } from "@/components/videos/lazy-youtube-embed";
import { RetryButton } from "@/components/videos/retry-button";
import { VideoFilters } from "@/components/videos/video-filters";
import {
  listPublicVideoCategories,
  listPublishedVideos,
} from "@/services/videos.service";
import type { ArticleCategoryDto } from "@/types/articles";
import type { VideoPreview } from "@/types/content";
import type { PublishedVideoSummaryDto } from "@/types/videos";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "Video Lectures",
  description:
    "Concept lectures, current affairs discussions, and UPSC CSE preparation strategy videos from Kardashev SK Academy.",
};

interface VideosPageProps {
  searchParams: Promise<{
    category?: string;
    q?: string;
    page?: string;
  }>;
}

const PAGE_SIZE = 9;

function buildPageUrl(params: {
  category?: string;
  q?: string;
  page: number;
}) {
  const sp = new URLSearchParams();
  if (params.category) sp.set("category", params.category);
  if (params.q) sp.set("q", params.q);
  if (params.page > 1) sp.set("page", String(params.page));
  const qs = sp.toString();
  return qs ? `/videos?${qs}` : "/videos";
}

function toVideoPreview(item: PublishedVideoSummaryDto): VideoPreview {
  return {
    slug: item.slug,
    title: item.title,
    category: item.categories[0]?.category.name ?? "Video Lecture",
    youtubeVideoId: item.youtubeVideoId,
    youtubeUrl: `https://www.youtube.com/watch?v=${item.youtubeVideoId}`,
  };
}

export default async function VideosPage({ searchParams }: VideosPageProps) {
  const resolved = await searchParams;
  const activeCategorySlug = resolved.category?.trim() || undefined;
  const activeQuery = resolved.q?.trim() || undefined;
  const parsedPage = Number(resolved.page ?? "1");
  const currentPage =
    Number.isFinite(parsedPage) && parsedPage >= 1
      ? Math.floor(parsedPage)
      : 1;

  const [catRes, videoRes] = await Promise.allSettled([
    listPublicVideoCategories(),
    listPublishedVideos({
      page: currentPage,
      limit: PAGE_SIZE,
      category: activeCategorySlug,
      q: activeQuery,
      sort: "latest",
    }),
  ]);

  const categories: ArticleCategoryDto[] =
    catRes.status === "fulfilled" ? catRes.value : [];
  const backendUnavailable = videoRes.status === "rejected";
  const videos: PublishedVideoSummaryDto[] =
    videoRes.status === "fulfilled" ? videoRes.value.items : [];
  const totalPages =
    videoRes.status === "fulfilled" ? videoRes.value.pagination.totalPages : 1;

  const isDefaultFirstPage =
    currentPage === 1 && !activeCategorySlug && !activeQuery;
  const featuredVideo =
    isDefaultFirstPage && videos.length > 0 ? videos[0] : null;
  const gridVideos = featuredVideo ? videos.slice(1) : videos;
  const cards = gridVideos.map(toVideoPreview);

  return (
    <>
      <section className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Videos" }]}
          />

          <div className="mt-8 max-w-3xl">
            <p className="font-serif text-lg italic text-[#595959]">
              Recorded Sessions &amp; Lectures
            </p>
            <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
              Video Lectures
            </h1>
            <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
              Structured concept lectures, current affairs breakdowns, and
              strategy sessions by Satender Sir.
            </p>
          </div>

          <div className="mt-8">
            <VideoFilters
              categories={categories}
              activeCategorySlug={activeCategorySlug}
              activeQuery={activeQuery}
            />
          </div>
        </div>
      </section>

      <section className="bg-kardashev-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 md:py-16">
          {backendUnavailable ? (
            <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center sm:p-10">
              <p className="font-display text-lg font-semibold text-kardashev-black">
                Video lectures could not be loaded right now.
              </p>
              <p className="mt-2 text-sm text-[#595959]">
                Please try again shortly.
              </p>
              <RetryButton />
            </div>
          ) : videos.length === 0 ? (
            <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center sm:p-10">
              <p className="font-display text-lg font-semibold text-kardashev-black">
                No published video lectures match your selection.
              </p>
              <p className="mt-2 text-sm text-[#595959]">
                Try clearing your search or selecting another lecture category.
              </p>
              {(activeCategorySlug || activeQuery) && (
                <Link
                  href="/videos"
                  className="mt-6 inline-block border border-kardashev-black px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
                >
                  Clear filters and view all videos
                </Link>
              )}
            </div>
          ) : (
            <div className="space-y-10">
              {featuredVideo && (
                <section
                  aria-labelledby="featured-video-heading"
                  className="space-y-4"
                >
                  <div className="grid gap-6 border border-kardashev-black/15 bg-kardashev-offwhite p-5 lg:grid-cols-12 lg:items-center lg:p-6">
                    <div className="lg:col-span-7">
                      <LazyYouTubeEmbed
                        title={featuredVideo.title}
                        youtubeVideoId={featuredVideo.youtubeVideoId}
                        youtubeUrl={`https://www.youtube.com/watch?v=${featuredVideo.youtubeVideoId}`}
                        category={featuredVideo.categories[0]?.category.name}
                      />
                    </div>
                    <div className="space-y-3 lg:col-span-5">
                      <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
                        Latest Lecture
                      </p>
                      <h2
                        id="featured-video-heading"
                        className="font-display text-2xl font-semibold tracking-tight text-kardashev-black"
                      >
                        {featuredVideo.title}
                      </h2>
                      {featuredVideo.description && (
                        <p className="line-clamp-3 text-sm leading-relaxed text-[#595959]">
                          {featuredVideo.description}
                        </p>
                      )}
                      <div className="pt-2">
                        <Link
                          href={`/videos/${featuredVideo.slug}`}
                          className="inline-flex items-center text-sm font-medium text-kardashev-black underline underline-offset-4 hover:text-[#595959]"
                        >
                          Open lecture notes &amp; details →
                        </Link>
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {cards.length > 0 && (
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {cards.map((video) => (
                    <VideoCard key={video.slug} video={video} />
                  ))}
                </div>
              )}

              {totalPages > 1 && (
                <nav
                  aria-label="Videos pagination"
                  className="flex items-center justify-between border-t border-kardashev-black/10 pt-6"
                >
                  <span className="text-xs text-[#595959]">
                    Page {currentPage} of {totalPages}
                  </span>
                  <div className="flex items-center gap-2">
                    {currentPage > 1 && (
                      <Link
                        href={buildPageUrl({
                          category: activeCategorySlug,
                          q: activeQuery,
                          page: currentPage - 1,
                        })}
                        className="border border-kardashev-black/20 px-3 py-1.5 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
                      >
                        Previous
                      </Link>
                    )}
                    {currentPage < totalPages && (
                      <Link
                        href={buildPageUrl({
                          category: activeCategorySlug,
                          q: activeQuery,
                          page: currentPage + 1,
                        })}
                        className="border border-kardashev-black/20 px-3 py-1.5 text-xs font-medium text-kardashev-black hover:bg-kardashev-offwhite"
                      >
                        Next
                      </Link>
                    )}
                  </div>
                </nav>
              )}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
