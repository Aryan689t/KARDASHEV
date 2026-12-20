import { ExternalLink } from "lucide-react";
import { VideoCard } from "@/components/cards/video-card";
import { SectionHeading } from "@/components/layout/section-heading";
import { YOUTUBE_CHANNEL_URL } from "@/data/home-placeholders";
import type { VideoPreview } from "@/types/content";

interface VideosSectionProps {
  items: VideoPreview[];
  unavailable: boolean;
}

export function VideosSection({ items, unavailable }: VideosSectionProps) {
  return (
    <section className="bg-kardashev-black text-kardashev-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <SectionHeading
          dark
          eyebrow="YouTube Lecture Library"
          title="Featured Video Lectures"
          description="Concept-driven sessions from the Kardashev SK Academy UPSC YouTube channel, organized by subject."
          actionLabel="Browse all videos"
          actionHref="/videos"
        />

        {unavailable ? (
          <div className="mt-10 border border-kardashev-white/15 bg-kardashev-white/5 p-8 text-center text-sm text-kardashev-white/75">
            Video lectures are temporarily unavailable. Please visit the Videos
            page or our YouTube channel.
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 flex flex-col items-center justify-between gap-4 border border-kardashev-white/15 bg-kardashev-white/5 p-8 text-center sm:flex-row sm:text-left">
            <p className="text-sm text-kardashev-white/80">
              Published lecture videos will appear here. You can also explore
              sessions directly on the Kardashev SK Academy UPSC YouTube
              channel.
            </p>
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 border border-kardashev-white/30 px-4 py-2 text-xs font-medium text-kardashev-white transition-colors hover:bg-kardashev-white hover:text-kardashev-black"
            >
              <span>Visit YouTube Channel</span>
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>
        ) : (
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((video) => (
              <VideoCard key={video.slug} video={video} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
