import { prisma } from "../config/prisma";
import { env } from "../config/env";
import { AppError } from "../middleware/errorHandler";
import { isPrismaKnownError } from "../utils/prismaErrors";
import { extractYouTubeVideoId } from "../validators/video.validators";

const YOUTUBE_API_BASE = "https://www.googleapis.com/youtube/v3";
const DEFAULT_MAX_PLAYLIST_PAGES = 100;
const REQUEST_TIMEOUT_MS = 15_000;

interface YouTubeThumbnail {
  url?: string;
}

interface YouTubeThumbnails {
  maxres?: YouTubeThumbnail;
  standard?: YouTubeThumbnail;
  high?: YouTubeThumbnail;
  medium?: YouTubeThumbnail;
  default?: YouTubeThumbnail;
}

interface YouTubeChannelResponse {
  items?: Array<{
    id?: string;
    snippet?: {
      title?: string;
    };
    contentDetails?: {
      relatedPlaylists?: {
        uploads?: string;
      };
    };
  }>;
  error?: {
    code?: number;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

interface YouTubePlaylistItemsResponse {
  nextPageToken?: string;
  items?: Array<{
    snippet?: {
      title?: string;
      description?: string;
      thumbnails?: YouTubeThumbnails;
      resourceId?: {
        videoId?: string;
      };
    };
    contentDetails?: {
      videoId?: string;
    };
    status?: {
      privacyStatus?: string;
    };
  }>;
  error?: {
    code?: number;
    errors?: Array<{ reason?: string; message?: string }>;
  };
}

export interface YouTubeSyncImportedVideo {
  id: string;
  title: string;
  slug: string;
  youtubeVideoId: string;
}

export interface YouTubeSyncItemError {
  youtubeVideoId: string;
  title: string;
  reason: string;
}

export interface YouTubeSyncResult {
  channelId: string;
  channelTitle: string;
  channelHandle: string;
  totalFetched: number;
  importedCount: number;
  skippedExistingCount: number;
  skippedUnavailableCount: number;
  failedCount: number;
  partialSync: boolean;
  truncatedReason: string | null;
  importedVideos: YouTubeSyncImportedVideo[];
  errors: YouTubeSyncItemError[];
}

export interface YouTubeSyncDeps {
  fetchFn?: typeof fetch;
  prismaClient?: Pick<typeof prisma, "video">;
  getConfig?: () => {
    apiKey?: string;
    channelHandle: string;
    maxPlaylistPages?: number;
  };
}

function normalizeHandle(handle: string): string {
  const trimmed = handle.trim();
  return trimmed.startsWith("@") ? trimmed : `@${trimmed}`;
}

function slugifyTitle(title: string, youtubeVideoId: string): string {
  const normalized = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 240)
    .replace(/-+$/g, "");

  return normalized || `video-${youtubeVideoId.toLowerCase()}`;
}

function allocateUniqueSlug(
  title: string,
  youtubeVideoId: string,
  usedSlugs: Set<string>
): string {
  const base = slugifyTitle(title, youtubeVideoId);
  if (!usedSlugs.has(base)) {
    return base;
  }

  const withVideoId = `${base.slice(0, 260)}-${youtubeVideoId.toLowerCase()}`;
  if (!usedSlugs.has(withVideoId)) {
    return withVideoId;
  }

  let counter = 2;
  while (counter < 10_000) {
    const candidate = `${base.slice(0, 260)}-${counter}`;
    if (!usedSlugs.has(candidate)) {
      return candidate;
    }
    counter += 1;
  }

  return `video-${youtubeVideoId.toLowerCase()}-${Date.now().toString(36)}`;
}

function pickBestThumbnail(thumbnails?: YouTubeThumbnails): string | null {
  if (!thumbnails) return null;
  const candidate =
    thumbnails.maxres?.url ??
    thumbnails.standard?.url ??
    thumbnails.high?.url ??
    thumbnails.medium?.url ??
    thumbnails.default?.url ??
    null;

  if (!candidate) return null;
  return candidate.startsWith("https://") || candidate.startsWith("http://")
    ? candidate
    : null;
}

function isSlugConflict(error: unknown): boolean {
  if (!isPrismaKnownError(error, "P2002")) return false;
  const target = error.meta?.target;
  if (Array.isArray(target)) {
    return target.includes("slug");
  }
  if (typeof target === "string") {
    return target.includes("slug");
  }
  return false;
}

function mapYouTubeHttpError(
  status: number,
  payload: { error?: { errors?: Array<{ reason?: string }> } } | null
): AppError {
  const reason = payload?.error?.errors?.[0]?.reason;

  if (
    status === 403 &&
    (reason === "quotaExceeded" ||
      reason === "dailyLimitExceeded" ||
      reason === "rateLimitExceeded" ||
      reason === "userRateLimitExceeded")
  ) {
    return new AppError(
      429,
      "YOUTUBE_QUOTA_EXCEEDED",
      "YouTube Data API quota exceeded. Please try again later."
    );
  }

  if (status === 400 || status === 401 || status === 403) {
    return new AppError(
      502,
      "YOUTUBE_API_ERROR",
      "YouTube Data API rejected the request. Check backend YouTube API key configuration."
    );
  }

  if (status === 404) {
    return new AppError(
      404,
      "YOUTUBE_CHANNEL_NOT_FOUND",
      "Configured YouTube channel or uploads playlist was not found."
    );
  }

  return new AppError(
    502,
    "YOUTUBE_API_ERROR",
    `YouTube Data API returned HTTP ${status}.`
  );
}

async function fetchYouTubeJson<T>(
  fetchFn: typeof fetch,
  url: string
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  let response: Response;
  try {
    response = await fetchFn(url, {
      method: "GET",
      signal: controller.signal,
    });
  } catch {
    throw new AppError(
      502,
      "YOUTUBE_API_UNAVAILABLE",
      "Unable to reach YouTube Data API."
    );
  } finally {
    clearTimeout(timeout);
  }

  let payload: T | null = null;
  try {
    payload = (await response.json()) as T;
  } catch {
    payload = null;
  }

  if (!response.ok || payload === null) {
    throw mapYouTubeHttpError(
      response.status,
      payload as { error?: { errors?: Array<{ reason?: string }> } } | null
    );
  }

  return payload;
}

export function createYouTubeSyncService(deps: YouTubeSyncDeps = {}) {
  const fetchFn = deps.fetchFn ?? fetch;
  const prismaClient = deps.prismaClient ?? prisma;
  const getConfig =
    deps.getConfig ??
    (() => ({
      apiKey: env.YOUTUBE_API_KEY,
      channelHandle: env.YOUTUBE_CHANNEL_HANDLE,
      maxPlaylistPages: DEFAULT_MAX_PLAYLIST_PAGES,
    }));

  return {
    async syncChannelVideos(adminUserId: string): Promise<YouTubeSyncResult> {
      const config = getConfig();
      if (!config.apiKey) {
        throw new AppError(
          503,
          "YOUTUBE_SYNC_NOT_CONFIGURED",
          "YouTube Data API is not configured on the backend."
        );
      }

      const channelHandle = normalizeHandle(config.channelHandle);
      const maxPages = config.maxPlaylistPages ?? DEFAULT_MAX_PLAYLIST_PAGES;

      const channelUrl = `${YOUTUBE_API_BASE}/channels?part=contentDetails,snippet&forHandle=${encodeURIComponent(
        channelHandle
      )}&key=${encodeURIComponent(config.apiKey)}`;

      const channelData = await fetchYouTubeJson<YouTubeChannelResponse>(
        fetchFn,
        channelUrl
      );

      const channelItem = channelData.items?.[0];
      const channelId = channelItem?.id;
      const uploadsPlaylistId =
        channelItem?.contentDetails?.relatedPlaylists?.uploads;

      if (!channelId || !uploadsPlaylistId) {
        throw new AppError(
          404,
          "YOUTUBE_CHANNEL_NOT_FOUND",
          `YouTube channel "${channelHandle}" was not found or has no uploads playlist.`
        );
      }

      const channelTitle =
        channelItem?.snippet?.title?.trim() || channelHandle;

      let totalFetched = 0;
      let skippedUnavailableCount = 0;
      let skippedExistingCount = 0;
      let partialSync = false;
      let truncatedReason: string | null = null;

      interface ExtractedVideo {
        youtubeVideoId: string;
        title: string;
        description: string | null;
        thumbnailUrl: string | null;
      }

      const candidates: ExtractedVideo[] = [];
      const seenInPlaylist = new Set<string>();
      const seenPageTokens = new Set<string>();
      let pageToken: string | undefined;
      let pageCount = 0;

      while (true) {
        if (pageCount >= maxPages) {
          partialSync = true;
          truncatedReason = `Reached pagination safety limit (${maxPages} pages). Older videos beyond this limit were not fetched.`;
          break;
        }

        const playlistUrl = new URL(`${YOUTUBE_API_BASE}/playlistItems`);
        playlistUrl.searchParams.set("part", "snippet,status,contentDetails");
        playlistUrl.searchParams.set("playlistId", uploadsPlaylistId);
        playlistUrl.searchParams.set("maxResults", "50");
        playlistUrl.searchParams.set("key", config.apiKey);
        if (pageToken) {
          playlistUrl.searchParams.set("pageToken", pageToken);
        }

        const pageData = await fetchYouTubeJson<YouTubePlaylistItemsResponse>(
          fetchFn,
          playlistUrl.toString()
        );
        pageCount += 1;

        const items = pageData.items ?? [];
        totalFetched += items.length;

        for (const item of items) {
          const rawVideoId =
            item.contentDetails?.videoId ?? item.snippet?.resourceId?.videoId;
          const youtubeVideoId = rawVideoId
            ? extractYouTubeVideoId(rawVideoId)
            : null;
          const privacyStatus = item.status?.privacyStatus;
          const rawTitle = item.snippet?.title?.trim() ?? "";

          if (
            !youtubeVideoId ||
            (privacyStatus && privacyStatus !== "public") ||
            !rawTitle ||
            rawTitle === "Deleted video" ||
            rawTitle === "Private video"
          ) {
            skippedUnavailableCount += 1;
            continue;
          }

          if (seenInPlaylist.has(youtubeVideoId)) {
            continue;
          }
          seenInPlaylist.add(youtubeVideoId);

          candidates.push({
            youtubeVideoId,
            title: rawTitle.slice(0, 255),
            description: item.snippet?.description?.trim() || null,
            thumbnailUrl: pickBestThumbnail(item.snippet?.thumbnails),
          });
        }

        const nextToken = pageData.nextPageToken?.trim();
        if (!nextToken) {
          break;
        }

        if (seenPageTokens.has(nextToken)) {
          partialSync = true;
          truncatedReason =
            "Pagination halted because YouTube returned a repeated page token.";
          break;
        }

        seenPageTokens.add(nextToken);
        pageToken = nextToken;
      }

      const existingRecords = await prismaClient.video.findMany({
        select: {
          youtubeVideoId: true,
          slug: true,
        },
      });

      const existingVideoIds = new Set(
        existingRecords.map((record) => record.youtubeVideoId)
      );
      const usedSlugs = new Set(existingRecords.map((record) => record.slug));

      const importedVideos: YouTubeSyncImportedVideo[] = [];
      const errors: YouTubeSyncItemError[] = [];

      for (const candidate of candidates) {
        if (existingVideoIds.has(candidate.youtubeVideoId)) {
          skippedExistingCount += 1;
          continue;
        }

        let slug = allocateUniqueSlug(
          candidate.title,
          candidate.youtubeVideoId,
          usedSlugs
        );

        try {
          const created = await prismaClient.video.create({
            data: {
              title: candidate.title,
              slug,
              description: candidate.description,
              youtubeVideoId: candidate.youtubeVideoId,
              thumbnailUrl: candidate.thumbnailUrl,
              status: "draft",
              uploadedBy: adminUserId,
              publishedAt: null,
            },
            select: {
              id: true,
              title: true,
              slug: true,
              youtubeVideoId: true,
            },
          });

          existingVideoIds.add(candidate.youtubeVideoId);
          usedSlugs.add(created.slug);
          importedVideos.push(created);
        } catch (error) {
          if (isPrismaKnownError(error, "P2002")) {
            if (isSlugConflict(error)) {
              slug = `${slug.slice(0, 240)}-${candidate.youtubeVideoId.toLowerCase()}-${Date.now().toString(36).slice(-4)}`;
              try {
                const retried = await prismaClient.video.create({
                  data: {
                    title: candidate.title,
                    slug,
                    description: candidate.description,
                    youtubeVideoId: candidate.youtubeVideoId,
                    thumbnailUrl: candidate.thumbnailUrl,
                    status: "draft",
                    uploadedBy: adminUserId,
                    publishedAt: null,
                  },
                  select: {
                    id: true,
                    title: true,
                    slug: true,
                    youtubeVideoId: true,
                  },
                });
                existingVideoIds.add(candidate.youtubeVideoId);
                usedSlugs.add(retried.slug);
                importedVideos.push(retried);
                continue;
              } catch (retryError) {
                if (
                  isPrismaKnownError(retryError, "P2002") &&
                  !isSlugConflict(retryError)
                ) {
                  existingVideoIds.add(candidate.youtubeVideoId);
                  skippedExistingCount += 1;
                  continue;
                }
                errors.push({
                  youtubeVideoId: candidate.youtubeVideoId,
                  title: candidate.title,
                  reason: "Failed to allocate a unique slug during import.",
                });
                continue;
              }
            }

            // Duplicate youtubeVideoId caught by DB unique constraint: preserve existing CMS record.
            existingVideoIds.add(candidate.youtubeVideoId);
            skippedExistingCount += 1;
            continue;
          }

          errors.push({
            youtubeVideoId: candidate.youtubeVideoId,
            title: candidate.title,
            reason: "Unexpected database error while importing draft video.",
          });
        }
      }

      if (errors.length > 0 && !partialSync) {
        partialSync = true;
      }

      return {
        channelId,
        channelTitle,
        channelHandle,
        totalFetched,
        importedCount: importedVideos.length,
        skippedExistingCount,
        skippedUnavailableCount,
        failedCount: errors.length,
        partialSync,
        truncatedReason,
        importedVideos,
        errors,
      };
    },
  };
}

export const youtubeSyncService = createYouTubeSyncService();
export type YouTubeSyncService = ReturnType<typeof createYouTubeSyncService>;
