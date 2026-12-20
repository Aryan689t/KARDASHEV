import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, it } from "node:test";
import { Prisma, type PublishStatus } from "@prisma/client";
import express from "express";
import request from "supertest";
import {
  createAuthenticateMiddleware,
  type AuthDependencies,
} from "../middleware/authenticate";
import { errorHandler } from "../middleware/errorHandler";
import { notFoundHandler } from "../middleware/notFoundHandler";
import { createRateLimiters } from "../middleware/rateLimit";
import type { VideoService } from "../services/video.service";
import {
  createYouTubeSyncService,
  type YouTubeSyncDeps,
} from "../services/youtube-sync.service";
import { createVideoRouter } from "./video.routes";

interface StoredSyncVideo {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  youtubeVideoId: string;
  thumbnailUrl: string | null;
  status: PublishStatus;
  uploadedBy: string;
  publishedAt: Date | null;
}

function createTestSyncApp(options: {
  apiKey?: string;
  channelHandle?: string;
  maxPlaylistPages?: number;
  fetchFn: typeof fetch;
  initialVideos?: StoredSyncVideo[];
  simulateRaceP2002OnVideoId?: string;
}) {
  const videos: StoredSyncVideo[] = [...(options.initialVideos ?? [])];

  const prismaVideoMock = {
    async findMany() {
      return videos.map((v) => ({
        youtubeVideoId: v.youtubeVideoId,
        slug: v.slug,
      }));
    },
    async create(args: {
      data: {
        title: string;
        slug: string;
        description: string | null;
        youtubeVideoId: string;
        thumbnailUrl: string | null;
        status: PublishStatus;
        uploadedBy: string;
        publishedAt: Date | null;
      };
    }) {
      if (
        options.simulateRaceP2002OnVideoId &&
        args.data.youtubeVideoId === options.simulateRaceP2002OnVideoId
      ) {
        throw new Prisma.PrismaClientKnownRequestError(
          "Unique constraint failed",
          {
            code: "P2002",
            clientVersion: "6.0.0",
            meta: { target: ["youtube_video_id"] },
          }
        );
      }

      if (videos.some((v) => v.youtubeVideoId === args.data.youtubeVideoId)) {
        throw new Prisma.PrismaClientKnownRequestError(
          "Unique constraint failed",
          {
            code: "P2002",
            clientVersion: "6.0.0",
            meta: { target: ["youtube_video_id"] },
          }
        );
      }

      if (videos.some((v) => v.slug === args.data.slug)) {
        throw new Prisma.PrismaClientKnownRequestError(
          "Unique constraint failed",
          {
            code: "P2002",
            clientVersion: "6.0.0",
            meta: { target: ["slug"] },
          }
        );
      }

      const created: StoredSyncVideo = {
        id: randomUUID(),
        ...args.data,
      };
      videos.push(created);
      return {
        id: created.id,
        title: created.title,
        slug: created.slug,
        youtubeVideoId: created.youtubeVideoId,
      };
    },
  };

  const authDeps: AuthDependencies = {
    async verifyToken(token) {
      if (token === "educator-token") {
        return {
          id: "11111111-1111-4111-8111-111111111111",
          email: "educator@kardashev.test",
        };
      }
      if (token === "inactive-token") {
        return {
          id: "33333333-3333-4333-8333-333333333333",
          email: "inactive@kardashev.test",
        };
      }
      return null;
    },
    async findProfile(userId: string) {
      if (userId === "11111111-1111-4111-8111-111111111111") {
        return {
          id: userId,
          fullName: "Satender Sir",
          role: "educator",
          isActive: true,
        };
      }
      if (userId === "33333333-3333-4333-8333-333333333333") {
        return {
          id: userId,
          fullName: "Inactive User",
          role: "educator",
          isActive: false,
        };
      }
      return null;
    },
  };

  const syncService = createYouTubeSyncService({
    fetchFn: options.fetchFn,
    prismaClient: {
      video: prismaVideoMock,
    } as unknown as YouTubeSyncDeps["prismaClient"],
    getConfig: () => ({
      apiKey: options.apiKey,
      channelHandle: options.channelHandle ?? "@SATENDERGEOTECHUPSC",
      maxPlaylistPages: options.maxPlaylistPages,
    }),
  });

  const { youtubeSyncLimiter } = createRateLimiters({ youtubeSyncMax: 50 });
  const app = express();
  app.use(express.json());
  app.use(
    "/api/v1/videos",
    createVideoRouter(
      {} as VideoService,
      createAuthenticateMiddleware(authDeps),
      syncService,
      youtubeSyncLimiter
    )
  );
  app.use(notFoundHandler);
  app.use(errorHandler);

  return { app, videos };
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("YouTube Channel Sync API (POST /api/v1/videos/sync-youtube)", () => {
  it("rejects unauthenticated and inactive requests (401 / 403)", async () => {
    const { app } = createTestSyncApp({
      apiKey: "secret-yt-key",
      fetchFn: async () => jsonResponse(200, {}),
    });

    const unauthRes = await request(app).post("/api/v1/videos/sync-youtube");
    assert.equal(unauthRes.status, 401);

    const inactiveRes = await request(app)
      .post("/api/v1/videos/sync-youtube")
      .set("Authorization", "Bearer inactive-token");
    assert.equal(inactiveRes.status, 403);
  });

  it("returns 503 when YOUTUBE_API_KEY is not configured", async () => {
    const { app } = createTestSyncApp({
      apiKey: undefined,
      fetchFn: async () => jsonResponse(200, {}),
    });

    const res = await request(app)
      .post("/api/v1/videos/sync-youtube")
      .set("Authorization", "Bearer educator-token");
    assert.equal(res.status, 503);
    assert.equal(res.body.error.code, "YOUTUBE_SYNC_NOT_CONFIGURED");
  });

  it("resolves handle, paginates uploads, skips unavailable items, deduplicates slugs, and imports drafts", async () => {
    const requestedUrls: string[] = [];
    const fetchMock: typeof fetch = async (input) => {
      const url = String(input);
      requestedUrls.push(url);

      if (url.includes("/channels")) {
        return jsonResponse(200, {
          items: [
            {
              id: "UC_TEST_CHANNEL",
              snippet: { title: "Kardashev SK Academy UPSC" },
              contentDetails: {
                relatedPlaylists: { uploads: "UU_TEST_UPLOADS" },
              },
            },
          ],
        });
      }

      if (url.includes("/playlistItems") && !url.includes("pageToken=")) {
        return jsonResponse(200, {
          nextPageToken: "PAGE_2",
          items: [
            {
              contentDetails: { videoId: "dQw4w9WgXcQ" },
              status: { privacyStatus: "public" },
              snippet: {
                title: "Indian Monsoon System",
                description: "Lecture on monsoon dynamics",
                thumbnails: {
                  high: { url: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg" },
                },
              },
            },
            {
              contentDetails: { videoId: "priv1234567" },
              status: { privacyStatus: "private" },
              snippet: { title: "Private video" },
            },
          ],
        });
      }

      if (url.includes("pageToken=PAGE_2")) {
        return jsonResponse(200, {
          items: [
            {
              contentDetails: { videoId: "M7lc1UVf-VE" },
              status: { privacyStatus: "public" },
              snippet: {
                title: "Indian Monsoon System",
                description: "Part 2",
              },
            },
          ],
        });
      }

      return jsonResponse(404, {});
    };

    const { app, videos } = createTestSyncApp({
      apiKey: "secret-yt-key",
      fetchFn: fetchMock,
    });

    const res = await request(app)
      .post("/api/v1/videos/sync-youtube")
      .set("Authorization", "Bearer educator-token");

    assert.equal(res.status, 200);
    assert.equal(res.body.data.channelId, "UC_TEST_CHANNEL");
    assert.equal(res.body.data.totalFetched, 3);
    assert.equal(res.body.data.importedCount, 2);
    assert.equal(res.body.data.skippedUnavailableCount, 1);
    assert.equal(res.body.data.partialSync, false);
    assert.equal(videos.length, 2);
    assert.equal(videos[0].status, "draft");
    assert.equal(
      videos[0].uploadedBy,
      "11111111-1111-4111-8111-111111111111"
    );
    assert.equal(videos[0].slug, "indian-monsoon-system");
    assert.equal(videos[1].slug, "indian-monsoon-system-m7lc1uvf-ve");
    assert.ok(requestedUrls.some((u) => u.includes("forHandle=%40SATENDERGEOTECHUPSC")));
  });

  it("is idempotent on subsequent syncs and never overwrites manually edited CMS records", async () => {
    const fetchMock: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("/channels")) {
        return jsonResponse(200, {
          items: [
            {
              id: "UC_TEST_CHANNEL",
              snippet: { title: "Kardashev SK Academy UPSC" },
              contentDetails: {
                relatedPlaylists: { uploads: "UU_TEST_UPLOADS" },
              },
            },
          ],
        });
      }
      return jsonResponse(200, {
        items: [
          {
            contentDetails: { videoId: "dQw4w9WgXcQ" },
            status: { privacyStatus: "public" },
            snippet: {
              title: "Original YouTube Title",
              description: "Original YouTube Description",
            },
          },
          {
            contentDetails: { videoId: "NewVid12345" },
            status: { privacyStatus: "public" },
            snippet: {
              title: "New Upload",
              description: "Fresh lecture",
            },
          },
        ],
      });
    };

    const { app, videos } = createTestSyncApp({
      apiKey: "secret-yt-key",
      fetchFn: fetchMock,
      initialVideos: [
        {
          id: "existing-id-1",
          title: "Manually Edited CMS Title",
          slug: "custom-cms-slug",
          description: "Edited by Satender Sir",
          youtubeVideoId: "dQw4w9WgXcQ",
          thumbnailUrl: null,
          status: "published",
          uploadedBy: "11111111-1111-4111-8111-111111111111",
          publishedAt: new Date("2026-01-01T00:00:00Z"),
        },
      ],
    });

    const res = await request(app)
      .post("/api/v1/videos/sync-youtube")
      .set("Authorization", "Bearer educator-token");

    assert.equal(res.status, 200);
    assert.equal(res.body.data.importedCount, 1);
    assert.equal(res.body.data.skippedExistingCount, 1);
    assert.equal(videos.length, 2);
    assert.equal(videos[0].title, "Manually Edited CMS Title");
    assert.equal(videos[0].status, "published");
    assert.equal(videos[1].youtubeVideoId, "NewVid12345");
    assert.equal(videos[1].status, "draft");
  });

  it("handles P2002 youtubeVideoId race conflicts non-destructively", async () => {
    const fetchMock: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("/channels")) {
        return jsonResponse(200, {
          items: [
            {
              id: "UC_TEST_CHANNEL",
              contentDetails: { relatedPlaylists: { uploads: "UU_TEST" } },
            },
          ],
        });
      }
      return jsonResponse(200, {
        items: [
          {
            contentDetails: { videoId: "RaceVid1234" },
            status: { privacyStatus: "public" },
            snippet: { title: "Concurrent Insert" },
          },
        ],
      });
    };

    const { app } = createTestSyncApp({
      apiKey: "secret-yt-key",
      fetchFn: fetchMock,
      simulateRaceP2002OnVideoId: "RaceVid1234",
    });

    const res = await request(app)
      .post("/api/v1/videos/sync-youtube")
      .set("Authorization", "Bearer educator-token");

    assert.equal(res.status, 200);
    assert.equal(res.body.data.importedCount, 0);
    assert.equal(res.body.data.skippedExistingCount, 1);
    assert.equal(res.body.data.failedCount, 0);
  });

  it("reports partialSync accurately when pagination safety limit is reached", async () => {
    const fetchMock: typeof fetch = async (input) => {
      const url = String(input);
      if (url.includes("/channels")) {
        return jsonResponse(200, {
          items: [
            {
              id: "UC_TEST_CHANNEL",
              contentDetails: { relatedPlaylists: { uploads: "UU_TEST" } },
            },
          ],
        });
      }
      return jsonResponse(200, {
        nextPageToken: "MORE_PAGES",
        items: [
          {
            contentDetails: { videoId: "PageOne1234" },
            status: { privacyStatus: "public" },
            snippet: { title: "Page One Lecture" },
          },
        ],
      });
    };

    const { app } = createTestSyncApp({
      apiKey: "secret-yt-key",
      maxPlaylistPages: 1,
      fetchFn: fetchMock,
    });

    const res = await request(app)
      .post("/api/v1/videos/sync-youtube")
      .set("Authorization", "Bearer educator-token");

    assert.equal(res.status, 200);
    assert.equal(res.body.data.importedCount, 1);
    assert.equal(res.body.data.partialSync, true);
    assert.match(
      res.body.data.truncatedReason,
      /pagination safety limit/i
    );
  });

  it("maps YouTube quotaExceeded to 429 without exposing YOUTUBE_API_KEY", async () => {
    const secretKey = "SUPER_SECRET_YT_API_KEY_12345";
    const fetchMock: typeof fetch = async () =>
      jsonResponse(403, {
        error: {
          code: 403,
          errors: [{ reason: "quotaExceeded", message: "Quota exceeded" }],
        },
      });

    const { app } = createTestSyncApp({
      apiKey: secretKey,
      fetchFn: fetchMock,
    });

    const res = await request(app)
      .post("/api/v1/videos/sync-youtube")
      .set("Authorization", "Bearer educator-token");

    assert.equal(res.status, 429);
    assert.equal(res.body.error.code, "YOUTUBE_QUOTA_EXCEEDED");
    assert.equal(JSON.stringify(res.body).includes(secretKey), false);
  });
});
