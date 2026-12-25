import Link from "next/link";
import { Clock, Play } from "lucide-react";
import { YouTubeThumbnail } from "@/components/videos/youtube-thumbnail";
import type { VideoPreview } from "@/types/content";

interface VideoCardProps {
  video: VideoPreview;
}

export function VideoCard({ video }: VideoCardProps) {
  return (
    <article className="group flex flex-col justify-between border border-kardashev-white/15 bg-kardashev-black transition-colors hover:border-kardashev-white/35">
      <div>
        <div className="relative flex aspect-video items-center justify-center overflow-hidden border-b border-kardashev-white/15 bg-kardashev-white/5">
          <YouTubeThumbnail
            title={video.title}
            youtubeVideoId={video.youtubeVideoId}
            youtubeUrl={video.youtubeUrl}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-kardashev-black/30 transition-colors group-hover:bg-kardashev-black/20"
          />
          <div className="relative z-10 flex h-12 w-12 items-center justify-center border border-kardashev-white/40 bg-kardashev-black/80 text-kardashev-white transition-transform group-hover:scale-105">
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
          </div>
          {video.duration && (
            <span className="absolute bottom-3 right-3 z-10 inline-flex items-center gap-1 bg-kardashev-black/90 px-2 py-0.5 text-xs text-kardashev-white/80">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {video.duration}
            </span>
          )}
        </div>

        <div className="p-6">
          <p className="text-xs uppercase tracking-wider text-kardashev-white/60">
            {video.category}
          </p>
          <h3 className="mt-2 font-display text-lg font-semibold leading-snug tracking-tight text-kardashev-white">
            <Link href={`/videos/${video.slug}`} className="hover:underline">
              {video.title}
            </Link>
          </h3>
        </div>
      </div>

      <div className="border-t border-kardashev-white/15 px-6 py-4">
        <Link
          href={`/videos/${video.slug}`}
          className="inline-flex items-center gap-2 text-sm font-medium text-kardashev-white transition-colors hover:text-kardashev-white/75"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Watch Video</span>
        </Link>
      </div>
    </article>
  );
}
