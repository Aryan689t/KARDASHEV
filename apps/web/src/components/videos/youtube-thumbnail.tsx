"use client";

import { useState } from "react";

const YOUTUBE_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

/**
 * Extracts a valid 11-character YouTube video ID from an explicit ID or URL.
 */
export function resolveYouTubeVideoId(
  youtubeVideoId?: string,
  youtubeUrl?: string
): string | null {
  const direct = youtubeVideoId?.trim();
  if (direct && YOUTUBE_ID_PATTERN.test(direct)) {
    return direct;
  }

  if (!youtubeUrl) return null;
  try {
    const parsed = new URL(youtubeUrl);
    if (parsed.hostname === "youtu.be") {
      const id = parsed.pathname.replace(/^\//, "").split("/")[0];
      return id && YOUTUBE_ID_PATTERN.test(id) ? id : null;
    }
    const vParam = parsed.searchParams.get("v");
    if (vParam && YOUTUBE_ID_PATTERN.test(vParam)) {
      return vParam;
    }
    const segments = parsed.pathname.split("/").filter(Boolean);
    if (
      segments.length >= 2 &&
      (segments[0] === "embed" || segments[0] === "shorts") &&
      YOUTUBE_ID_PATTERN.test(segments[1])
    ) {
      return segments[1];
    }
  } catch {
    return null;
  }

  return null;
}

/**
 * Returns the standard YouTube hqdefault thumbnail URL for a video ID/URL.
 */
export function getYouTubeThumbnailUrl(
  youtubeVideoId?: string,
  youtubeUrl?: string
): string | null {
  const id = resolveYouTubeVideoId(youtubeVideoId, youtubeUrl);
  return id ? `https://i.ytimg.com/vi/${encodeURIComponent(id)}/hqdefault.jpg` : null;
}

interface YouTubeThumbnailProps {
  title: string;
  youtubeVideoId?: string;
  youtubeUrl?: string;
}

export function YouTubeThumbnail({
  title,
  youtubeVideoId,
  youtubeUrl,
}: YouTubeThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const src = getYouTubeThumbnailUrl(youtubeVideoId, youtubeUrl);

  if (!src || failed) {
    return (
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-br from-kardashev-black via-neutral-900 to-neutral-800"
      />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt={title}
      loading="lazy"
      onError={() => setFailed(true)}
      className="absolute inset-0 h-full w-full object-cover"
    />
  );
}
