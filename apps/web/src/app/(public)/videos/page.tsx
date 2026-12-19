import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { VideoCard } from "@/components/cards/video-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionHeading } from "@/components/layout/section-heading";
import { LazyYouTubeEmbed } from "@/components/videos/lazy-youtube-embed";
import { VideoFilters } from "@/components/videos/video-filters";
import { YOUTUBE_CHANNEL_URL } from "@/data/home-placeholders";
import {
  PLACEHOLDER_VIDEOS_LIBRARY,
  VIDEO_CATEGORIES,
} from "@/data/videos-placeholders";

export const metadata: Metadata = {
  title: "Video Lectures",
  description:
    "Structured UPSC and State PCS video lectures from Kardashev SK Academy UPSC (@SATENDERGEOTECHUPSC).",
};

interface VideosPageProps {
  searchParams: Promise<{
    category?: string;
    q?: string;
  }>;
}

export default async function VideosPage({ searchParams }: VideosPageProps) {
  const resolved = await searchParams;
  const activeCategory = VIDEO_CATEGORIES.find(
    (item) => item === resolved.category
  );
  const activeQuery = resolved.q?.trim() || undefined;

  const filtered = PLACEHOLDER_VIDEOS_LIBRARY.filter((video) => {
    if (activeCategory && video.category !== activeCategory) return false;
    if (activeQuery) {
      const needle = activeQuery.toLowerCase();
      const haystack =
        `${video.title} ${video.description} ${video.category}`.toLowerCase();
      if (!haystack.includes(needle)) return false;
    }
    return true;
  });

  const showFeatured = !activeCategory && !activeQuery;
  const featuredVideo =
    PLACEHOLDER_VIDEOS_LIBRARY.find((video) => video.featured) ??
    PLACEHOLDER_VIDEOS_LIBRARY[0];

  return (
    <>
      <section className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[{ label: "Home", href: "/" }, { label: "Videos" }]}
          />

          <div className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <div className="max-w-3xl">
              <p className="font-serif text-lg italic text-[#595959]">
                YouTube Lecture Library
              </p>
              <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
                Video Lectures
              </h1>
              <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
                Concept-driven UPSC CSE and State PCS sessions organized by
                subject from the Kardashev SK Academy UPSC YouTube channel.
              </p>
            </div>

            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-10 shrink-0 items-center gap-2 border border-kardashev-black/20 bg-kardashev-white px-4 text-xs font-medium text-kardashev-black transition-colors hover:bg-kardashev-black hover:text-kardashev-white"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              <span>@SATENDERGEOTECHUPSC</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          <p className="mt-6 border border-kardashev-black/15 bg-kardashev-white px-4 py-3 text-xs text-[#595959]">
            Illustrative sample dataset: Lecture titles, durations, and
            descriptions below are placeholder entries without fabricated
            YouTube video IDs. Verified YouTube embeds will be connected via the
            CMS.
          </p>

          <div className="mt-8">
            <VideoFilters
              activeCategory={activeCategory}
              activeQuery={activeQuery}
            />
          </div>
        </div>
      </section>

      <section className="border-b border-kardashev-white/15 bg-kardashev-black text-kardashev-white">
        <div className="mx-auto max-w-6xl space-y-16 px-4 py-16 sm:px-6 md:py-20">
          {showFeatured && featuredVideo && (
            <div>
              <SectionHeading
                dark
                eyebrow="Featured Lecture"
                title={featuredVideo.title}
                description={featuredVideo.description}
              />
              <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-8">
                  <LazyYouTubeEmbed
                    title={featuredVideo.title}
                    youtubeVideoId={featuredVideo.youtubeVideoId}
                    youtubeUrl={featuredVideo.youtubeUrl}
                    duration={featuredVideo.duration}
                    category={featuredVideo.category}
                  />
                </div>
                <div className="space-y-4 lg:col-span-4">
                  <p className="text-xs uppercase tracking-widest text-kardashev-white/60">
                    {featuredVideo.publishedAt}
                  </p>
                  {featuredVideo.keyTakeaways && (
                    <ul className="space-y-2 border-y border-kardashev-white/15 py-4 text-sm text-kardashev-white/75">
                      {featuredVideo.keyTakeaways.map((point) => (
                        <li key={point}>• {point}</li>
                      ))}
                    </ul>
                  )}
                  <Link
                    href={`/videos/${featuredVideo.slug}`}
                    className="inline-flex items-center gap-2 text-sm font-medium text-kardashev-white hover:underline"
                  >
                    <span>View lecture details</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          )}

          <div>
            <SectionHeading
              dark
              eyebrow={
                activeCategory || activeQuery ? "Filtered Results" : "Library"
              }
              title={activeCategory ? activeCategory : "Recently Added Videos"}
            />

            {filtered.length === 0 ? (
              <div className="mt-10 border border-kardashev-white/15 p-10 text-center">
                <p className="font-display text-lg font-semibold text-kardashev-white">
                  No video lectures match your current filter.
                </p>
                <p className="mt-2 text-sm text-kardashev-white/70">
                  Try clearing your search or selecting another subject
                  category.
                </p>
                <Link
                  href="/videos"
                  className="mt-6 inline-block border border-kardashev-white/30 px-4 py-2 text-sm font-medium text-kardashev-white transition-colors hover:bg-kardashev-white hover:text-kardashev-black"
                >
                  Reset filters
                </Link>
              </div>
            ) : (
              <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {filtered.map((video) => (
                  <VideoCard key={video.slug} video={video} />
                ))}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
