import { VideoCard } from "@/components/cards/video-card";
import { SectionHeading } from "@/components/layout/section-heading";
import { PLACEHOLDER_VIDEOS } from "@/data/home-placeholders";

export function VideosSection() {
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

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PLACEHOLDER_VIDEOS.map((video) => (
            <VideoCard key={video.slug} video={video} />
          ))}
        </div>
      </div>
    </section>
  );
}
