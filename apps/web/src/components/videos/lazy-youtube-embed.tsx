"use client";

import { useState } from "react";
import { ArrowUpRight, Clock, Play } from "lucide-react";
import { YouTubeThumbnail } from "@/components/videos/youtube-thumbnail";

interface LazyYouTubeEmbedProps {
  title: string;
  youtubeVideoId?: string;
  youtubeUrl: string;
  duration?: string;
  category?: string;
}

export function LazyYouTubeEmbed({
  title,
  youtubeVideoId,
  youtubeUrl,
  duration,
  category,
}: LazyYouTubeEmbedProps) {
  const [activated, setActivated] = useState(false);

  if (activated && youtubeVideoId) {
    return (
      <div className="aspect-video w-full overflow-hidden border border-kardashev-white/15 bg-kardashev-black">
        <iframe
          className="h-full w-full"
          src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(
            youtubeVideoId
          )}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  if (activated && !youtubeVideoId) {
    return (
      <div className="flex aspect-video w-full flex-col items-center justify-center border border-kardashev-white/20 bg-kardashev-black p-6 text-center text-kardashev-white">
        <p className="font-display text-base font-semibold">
          Illustrative Video Placeholder
        </p>
        <p className="mt-2 max-w-md text-sm text-kardashev-white/75">
          No YouTube video ID is attached to this sample lecture yet. Once
          published with a verified YouTube ID, the embedded player will load
          here on demand.
        </p>
        <a
          href={youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-1.5 border border-kardashev-white/30 px-4 py-2 text-xs font-medium text-kardashev-white transition-colors hover:bg-kardashev-white hover:text-kardashev-black"
        >
          <span>Watch on YouTube (@SATENDERGEOTECHUPSC)</span>
          <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    );
  }

  return (
    <div className="relative flex aspect-video w-full flex-col items-center justify-center overflow-hidden border border-kardashev-white/15 bg-kardashev-black text-kardashev-white">
      <YouTubeThumbnail
        title={title}
        youtubeVideoId={youtubeVideoId}
        youtubeUrl={youtubeUrl}
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-kardashev-black/45"
      />
      {category && (
        <span className="absolute left-4 top-4 z-10 border border-kardashev-white/20 bg-kardashev-black/80 px-2.5 py-1 text-xs uppercase tracking-wider text-kardashev-white/80">
          {category}
        </span>
      )}

      <button
        type="button"
        onClick={() => setActivated(true)}
        aria-label={`Play ${title}`}
        className="group relative z-10 flex flex-col items-center gap-3 p-4 text-center"
      >
        <span className="flex h-16 w-16 items-center justify-center border border-kardashev-white/35 bg-kardashev-black/75 transition-transform group-hover:scale-105 group-hover:bg-kardashev-white group-hover:text-kardashev-black">
          <Play className="h-6 w-6 fill-current" aria-hidden="true" />
        </span>
        <span className="text-xs font-medium uppercase tracking-widest text-kardashev-white/90">
          Click to load video player
        </span>
      </button>

      {duration && (
        <span className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-1 bg-kardashev-black/90 px-2.5 py-1 text-xs text-kardashev-white/80">
          <Clock className="h-3 w-3" aria-hidden="true" />
          {duration}
        </span>
      )}
    </div>
  );
}
