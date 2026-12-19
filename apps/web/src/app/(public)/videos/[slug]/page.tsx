import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Clock, Play } from "lucide-react";
import { VideoCard } from "@/components/cards/video-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionHeading } from "@/components/layout/section-heading";
import { LazyYouTubeEmbed } from "@/components/videos/lazy-youtube-embed";
import {
  getRelatedVideos,
  getVideoBySlug,
  PLACEHOLDER_VIDEOS_LIBRARY,
} from "@/data/videos-placeholders";

interface VideoDetailPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return PLACEHOLDER_VIDEOS_LIBRARY.map((video) => ({
    slug: video.slug,
  }));
}

export async function generateMetadata({
  params,
}: VideoDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const video = getVideoBySlug(slug);
  if (!video) {
    return { title: "Video Not Found" };
  }
  return {
    title: video.title,
    description: video.description,
  };
}

export default async function VideoDetailPage({
  params,
}: VideoDetailPageProps) {
  const { slug } = await params;
  const video = getVideoBySlug(slug);

  if (!video) {
    notFound();
  }

  const related = getRelatedVideos(video.slug, video.category);

  return (
    <>
      <article className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 md:py-20">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Videos", href: "/videos" },
              {
                label: video.category,
                href: `/videos?category=${encodeURIComponent(video.category)}`,
              },
              { label: video.title },
            ]}
          />

          <header className="mt-8 space-y-4">
            <div className="flex flex-wrap items-center gap-3 text-xs text-[#595959]">
              <span className="bg-kardashev-black px-2.5 py-1 font-medium uppercase tracking-wider text-kardashev-white">
                {video.category}
              </span>
              <span>{video.publishedAt}</span>
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                {video.duration}
              </span>
            </div>

            <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight text-kardashev-black sm:text-4xl">
              {video.title}
            </h1>
          </header>

          <div className="mt-8">
            <LazyYouTubeEmbed
              title={video.title}
              youtubeVideoId={video.youtubeVideoId}
              youtubeUrl={video.youtubeUrl}
              duration={video.duration}
              category={video.category}
            />
          </div>

          <div className="mt-8 space-y-6">
            <p className="text-base leading-relaxed text-[#595959] sm:text-lg">
              {video.description}
            </p>

            {video.keyTakeaways && video.keyTakeaways.length > 0 && (
              <section className="border border-kardashev-black/15 bg-kardashev-white p-6">
                <h2 className="font-display text-lg font-semibold text-kardashev-black">
                  Key Topics Covered
                </h2>
                <ul className="mt-3 space-y-2 text-sm text-[#595959]">
                  {video.keyTakeaways.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </section>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-kardashev-black/10 pt-6">
              <Link
                href="/videos"
                className="inline-flex items-center gap-1.5 text-sm font-medium text-kardashev-black hover:underline"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Video Library</span>
              </Link>

              <a
                href={video.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 bg-kardashev-black px-5 py-2.5 text-sm font-medium text-kardashev-white transition-colors hover:bg-kardashev-black/85"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Watch on YouTube</span>
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </article>

      <section className="border-b border-kardashev-white/15 bg-kardashev-black text-kardashev-white">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-20">
          <SectionHeading
            dark
            eyebrow="Continue Watching"
            title="Related Videos"
            actionLabel="All Videos"
            actionHref="/videos"
          />

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((item) => (
              <VideoCard key={item.slug} video={item} />
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
