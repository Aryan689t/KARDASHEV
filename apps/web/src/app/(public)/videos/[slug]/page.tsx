import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { VideoCard } from "@/components/cards/video-card";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { SectionHeading } from "@/components/layout/section-heading";
import { LazyYouTubeEmbed } from "@/components/videos/lazy-youtube-embed";
import {
  getPublishedVideoBySlug,
  listPublishedVideos,
} from "@/services/videos.service";
import type { VideoPreview } from "@/types/content";

export const revalidate = 60;

interface VideoDetailPageProps {
  params: Promise<{ slug: string }>;
}

function formatDate(dateStr: string | null): string {
  if (!dateStr) return "Published";
  return new Date(dateStr).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export async function generateMetadata({
  params,
}: VideoDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  try {
    const video = await getPublishedVideoBySlug(slug);
    if (!video) {
      return { title: "Video Not Found" };
    }
    return {
      title: video.title,
      description: video.description ?? undefined,
      openGraph: {
        title: video.title,
        description: video.description ?? undefined,
        type: "video.other",
      },
    };
  } catch {
    return { title: "Video Lectures" };
  }
}

export default async function VideoDetailPage({
  params,
}: VideoDetailPageProps) {
  const { slug } = await params;

  let video = null;
  try {
    video = await getPublishedVideoBySlug(slug);
  } catch {
    video = null;
  }

  if (!video) {
    notFound();
  }

  const primaryCategory = video.categories[0]?.category;
  const youtubeUrl = `https://www.youtube.com/watch?v=${video.youtubeVideoId}`;

  let relatedCards: VideoPreview[] = [];
  try {
    const relatedRes = await listPublishedVideos({
      category: primaryCategory?.slug,
      limit: 4,
      sort: "latest",
    });
    relatedCards = relatedRes.items
      .filter((item) => item.slug !== video.slug)
      .slice(0, 3)
      .map((item) => ({
        slug: item.slug,
        title: item.title,
        category: item.categories[0]?.category.name ?? "Video Lecture",
        youtubeVideoId: item.youtubeVideoId,
        youtubeUrl: `https://www.youtube.com/watch?v=${item.youtubeVideoId}`,
      }));
  } catch {
    relatedCards = [];
  }

  return (
    <div className="bg-kardashev-white py-10 md:py-14">
      <div className="container-page space-y-12">
        <div className="space-y-6">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Videos", href: "/videos" },
              { label: video.title },
            ]}
          />

          <article className="mx-auto max-w-4xl space-y-8">
            <header className="space-y-4 border-b border-kardashev-black/10 pb-6">
              {video.categories.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {video.categories.map(({ category }) => (
                    <Link
                      key={category.id}
                      href={`/videos?category=${category.slug}`}
                      className="border border-kardashev-black/15 bg-kardashev-offwhite px-2.5 py-1 text-xs font-medium text-kardashev-black hover:border-kardashev-black"
                    >
                      {category.name}
                    </Link>
                  ))}
                </div>
              )}

              <h1 className="font-display text-3xl font-bold tracking-tight text-kardashev-black md:text-4xl">
                {video.title}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#595959]">
                <span>By {video.uploader.fullName}</span>
                <span aria-hidden="true">•</span>
                <time dateTime={video.publishedAt ?? video.updatedAt}>
                  {formatDate(video.publishedAt)}
                </time>
              </div>
            </header>

            <LazyYouTubeEmbed
              title={video.title}
              youtubeVideoId={video.youtubeVideoId}
              youtubeUrl={youtubeUrl}
              category={primaryCategory?.name}
            />

            {video.description && (
              <section
                aria-labelledby="video-overview-heading"
                className="space-y-3 border border-kardashev-black/10 bg-kardashev-offwhite p-6"
              >
                <h2
                  id="video-overview-heading"
                  className="font-display text-lg font-semibold text-kardashev-black"
                >
                  Lecture Overview
                </h2>
                <p className="whitespace-pre-line text-sm leading-relaxed text-[#262626]">
                  {video.description}
                </p>
              </section>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-kardashev-black/10 pt-6">
              <Link
                href="/videos"
                className="inline-flex items-center gap-2 text-sm font-medium text-kardashev-black hover:text-kardashev-blue"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Back to Video Lectures</span>
              </Link>

              <a
                href={youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 border border-kardashev-black/20 bg-kardashev-white px-4 py-2 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-offwhite"
              >
                <span>Watch on YouTube</span>
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </article>
        </div>

        {relatedCards.length > 0 && (
          <section className="space-y-6 border-t border-kardashev-black/10 pt-10">
            <SectionHeading
              title="Related Lectures"
              description="More sessions in this subject area."
            />
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {relatedCards.map((item) => (
                <VideoCard key={item.slug} video={item} />
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
