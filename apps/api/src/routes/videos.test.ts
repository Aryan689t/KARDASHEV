import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { describe, it } from "node:test";
import type { ContentType, PublishStatus } from "@prisma/client";
import express from "express";
import request from "supertest";
import {
  createAuthenticateMiddleware,
  type AuthDependencies,
} from "../middleware/authenticate";
import { AppError, errorHandler } from "../middleware/errorHandler";
import { notFoundHandler } from "../middleware/notFoundHandler";
import type {
  CreateVideoInput,
  ListAdminVideosOptions,
  ListPublicVideosOptions,
  UpdateVideoInput,
  VideoService,
} from "../services/video.service";
import { createVideoRouter } from "./video.routes";

interface StoredVideo {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  youtubeVideoId: string;
  thumbnailUrl: string | null;
  status: PublishStatus;
  uploadedBy: string;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
  categoryIds: string[];
}

function createInMemoryVideosApp() {
  const categories = [
    {
      id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
      name: "Geography",
      slug: "geography",
      contentType: "video" as ContentType,
      isActive: true,
    },
    {
      id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
      name: "Article Only",
      slug: "article-only",
      contentType: "article" as ContentType,
      isActive: true,
    },
  ];
  const videos: StoredVideo[] = [];

  const authDeps: AuthDependencies = {
    async verifyToken(token) {
      if (token === "educator-token") {
        return { id: "11111111-1111-4111-8111-111111111111" };
      }
      if (token === "tech-token") {
        return { id: "33333333-3333-4333-8333-333333333333" };
      }
      if (token === "inactive-token") {
        return { id: "22222222-2222-4222-8222-222222222222" };
      }
      return null;
    },
    async findProfile(userId) {
      if (userId === "11111111-1111-4111-8111-111111111111") {
        return {
          id: userId,
          fullName: "Satender",
          role: "educator",
          isActive: true,
        };
      }
      if (userId === "33333333-3333-4333-8333-333333333333") {
        return {
          id: userId,
          fullName: "Aryan",
          role: "technical_admin",
          isActive: true,
        };
      }
      if (userId === "22222222-2222-4222-8222-222222222222") {
        return {
          id: userId,
          fullName: "Inactive",
          role: "educator",
          isActive: false,
        };
      }
      return null;
    },
  };

  function formatVideo(v: StoredVideo) {
    return {
      ...v,
      uploader: { id: v.uploadedBy, fullName: "Satender" },
      categories: v.categoryIds
        .map((cid) => categories.find((c) => c.id === cid))
        .filter((c): c is (typeof categories)[number] => Boolean(c))
        .map((c) => ({
          category: { id: c.id, name: c.name, slug: c.slug, isActive: c.isActive },
        })),
    };
  }

  const mockVideoService: VideoService = {
    async listPublishedVideos(options: ListPublicVideosOptions) {
      const filtered = videos
        .filter((v) => v.status === "published")
        .filter((v) => {
          if (!options.category) return true;
          return v.categoryIds.some((cid) => {
            const cat = categories.find((c) => c.id === cid);
            return cat && cat.isActive && cat.slug === options.category;
          });
        })
        .filter((v) =>
          options.q
            ? v.title.toLowerCase().includes(options.q.toLowerCase())
            : true
        );

      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      const items = filtered.slice(start, start + options.limit).map((v) => ({
        id: v.id,
        title: v.title,
        slug: v.slug,
        description: v.description,
        youtubeVideoId: v.youtubeVideoId,
        thumbnailUrl: v.thumbnailUrl,
        publishedAt: v.publishedAt,
        categories: formatVideo(v).categories,
      }));

      return {
        items,
        pagination: {
          page: options.page,
          limit: options.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / options.limit)),
        },
      };
    },
    async getPublishedVideoBySlug(slug: string) {
      const found = videos.find(
        (v) => v.slug === slug && v.status === "published"
      );
      if (!found) {
        throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
      }
      return formatVideo(found) as never;
    },
    async listAdminVideos(options: ListAdminVideosOptions) {
      const filtered = videos.filter((v) =>
        options.status ? v.status === options.status : true
      );
      const total = filtered.length;
      const start = (options.page - 1) * options.limit;
      const items = filtered
        .slice(start, start + options.limit)
        .map((v) => formatVideo(v) as never);
      return {
        items,
        pagination: {
          page: options.page,
          limit: options.limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / options.limit)),
        },
      };
    },
    async getAdminVideoById(id: string) {
      const found = videos.find((v) => v.id === id);
      if (!found) {
        throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
      }
      return formatVideo(found) as never;
    },
    async createVideo(input: CreateVideoInput, uploadedBy: string) {
      if (
        videos.some(
          (v) =>
            v.slug === input.slug || v.youtubeVideoId === input.youtubeVideoId
        )
      ) {
        throw new AppError(
          409,
          "CONFLICT",
          "A video with this slug or YouTube video ID already exists."
        );
      }
      for (const cid of input.categoryIds) {
        const cat = categories.find(
          (c) => c.id === cid && c.contentType === "video"
        );
        if (!cat) {
          throw new AppError(
            400,
            "INVALID_CATEGORIES",
            "Invalid video categoryId."
          );
        }
      }
      const created: StoredVideo = {
        id: randomUUID(),
        title: input.title,
        slug: input.slug,
        description: input.description ?? null,
        youtubeVideoId: input.youtubeVideoId,
        thumbnailUrl: input.thumbnailUrl ?? null,
        status: "draft",
        uploadedBy,
        publishedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        categoryIds: [...new Set(input.categoryIds)],
      };
      videos.push(created);
      return formatVideo(created) as never;
    },
    async updateVideo(id: string, input: UpdateVideoInput) {
      const target = videos.find((v) => v.id === id);
      if (!target) {
        throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
      }
      if (
        input.slug &&
        videos.some((v) => v.id !== id && v.slug === input.slug)
      ) {
        throw new AppError(409, "CONFLICT", "Duplicate slug.");
      }
      if (
        input.youtubeVideoId &&
        videos.some(
          (v) => v.id !== id && v.youtubeVideoId === input.youtubeVideoId
        )
      ) {
        throw new AppError(409, "CONFLICT", "Duplicate YouTube video ID.");
      }
      if (input.categoryIds !== undefined) {
        for (const cid of input.categoryIds) {
          const cat = categories.find(
            (c) => c.id === cid && c.contentType === "video"
          );
          if (!cat) {
            throw new AppError(
              400,
              "INVALID_CATEGORIES",
              "Invalid video categoryId."
            );
          }
        }
        target.categoryIds = [...new Set(input.categoryIds)];
      }
      if (input.title !== undefined) target.title = input.title;
      if (input.slug !== undefined) target.slug = input.slug;
      if (input.description !== undefined) target.description = input.description;
      if (input.youtubeVideoId !== undefined) {
        target.youtubeVideoId = input.youtubeVideoId;
      }
      if (input.thumbnailUrl !== undefined) {
        target.thumbnailUrl = input.thumbnailUrl;
      }
      target.updatedAt = new Date();
      return formatVideo(target) as never;
    },
    async publishVideo(id: string) {
      const target = videos.find((v) => v.id === id);
      if (!target) {
        throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
      }
      if (target.categoryIds.length === 0) {
        throw new AppError(
          400,
          "PUBLISH_VALIDATION_ERROR",
          "Assign at least one video category before publishing."
        );
      }
      target.status = "published";
      target.publishedAt = target.publishedAt ?? new Date();
      return formatVideo(target) as never;
    },
    async unpublishVideo(id: string) {
      const target = videos.find((v) => v.id === id);
      if (!target) {
        throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
      }
      target.status = "draft";
      return formatVideo(target) as never;
    },
    async deleteVideo(id: string) {
      const idx = videos.findIndex((v) => v.id === id);
      if (idx === -1) {
        throw new AppError(404, "VIDEO_NOT_FOUND", "Video not found.");
      }
      videos.splice(idx, 1);
    },
  };

  const app = express();
  app.use(express.json());
  const auth = createAuthenticateMiddleware(authDeps);
  app.use("/api/v1/videos", createVideoRouter(mockVideoService, auth));
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}

describe("Videos CMS API", () => {
  const app = createInMemoryVideosApp();
  const validCategoryId = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
  const wrongCategoryId = "dddddddd-dddd-4ddd-8ddd-dddddddddddd";
  let videoId = "";

  it("rejects unauthenticated and inactive requests (401 / 403)", async () => {
    const unauth = await request(app).post("/api/v1/videos").send({
      title: "Unauth Video",
      slug: "unauth-video",
      youtubeVideoId: "abcDEF12345",
    });
    assert.equal(unauth.status, 401);

    const inactive = await request(app)
      .post("/api/v1/videos")
      .set("Authorization", "Bearer inactive-token")
      .send({
        title: "Inactive Video",
        slug: "inactive-video",
        youtubeVideoId: "abcDEF12345",
      });
    assert.equal(inactive.status, 403);
  });

  it("rejects non-YouTube domains and malformed IDs (400)", async () => {
    const badDomain = await request(app)
      .post("/api/v1/videos")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Arbitrary Domain Video",
        slug: "bad-domain",
        youtubeVideoId: "https://vimeo.com/12345678901",
      });
    assert.equal(badDomain.status, 400);
    assert.equal(badDomain.body.error.code, "VALIDATION_ERROR");

    const badId = await request(app)
      .post("/api/v1/videos")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Short ID Video",
        slug: "short-id",
        youtubeVideoId: "short",
      });
    assert.equal(badId.status, 400);
  });

  it("extracts 11-character ID from YouTube URL and stores draft", async () => {
    const res = await request(app)
      .post("/api/v1/videos")
      .set("Authorization", "Bearer educator-token")
      .send({
        title: "Plate Tectonics Lecture",
        slug: "plate-tectonics-lecture",
        description: "Conceptual overview.",
        youtubeVideoId: "https://www.youtube.com/watch?v=abcDEF12345",
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.status, "draft");
    assert.equal(res.body.data.youtubeVideoId, "abcDEF12345");
    videoId = res.body.data.id;
  });

  it("rejects duplicate slug or YouTube video ID (409)", async () => {
    const dupId = await request(app)
      .post("/api/v1/videos")
      .set("Authorization", "Bearer tech-token")
      .send({
        title: "Duplicate YT ID",
        slug: "different-slug",
        youtubeVideoId: "https://youtu.be/abcDEF12345",
      });
    assert.equal(dupId.status, 409);
  });

  it("rejects non-video categoryIds (400) and requires category before publish", async () => {
    const wrongCat = await request(app)
      .patch(`/api/v1/videos/${videoId}`)
      .set("Authorization", "Bearer educator-token")
      .send({ categoryIds: [wrongCategoryId] });
    assert.equal(wrongCat.status, 400);

    const failPub = await request(app)
      .patch(`/api/v1/videos/${videoId}/publish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(failPub.status, 400);
    assert.equal(failPub.body.error.code, "PUBLISH_VALIDATION_ERROR");

    const assignCat = await request(app)
      .patch(`/api/v1/videos/${videoId}`)
      .set("Authorization", "Bearer tech-token")
      .send({ categoryIds: [validCategoryId] });
    assert.equal(assignCat.status, 200);
    assert.equal(assignCat.body.data.status, "draft");
  });

  it("publishes video, exposes publicly, unpublishes while preserving data, and deletes", async () => {
    const pub = await request(app)
      .patch(`/api/v1/videos/${videoId}/publish`)
      .set("Authorization", "Bearer tech-token");
    assert.equal(pub.status, 200);
    assert.equal(pub.body.data.status, "published");

    const pubList = await request(app).get("/api/v1/videos");
    assert.equal(pubList.status, 200);
    assert.equal(pubList.body.data.items.length, 1);

    const pubDetail = await request(app).get(
      "/api/v1/videos/plate-tectonics-lecture"
    );
    assert.equal(pubDetail.status, 200);
    assert.equal(pubDetail.body.data.youtubeVideoId, "abcDEF12345");

    const unpub = await request(app)
      .patch(`/api/v1/videos/${videoId}/unpublish`)
      .set("Authorization", "Bearer educator-token");
    assert.equal(unpub.status, 200);
    assert.equal(unpub.body.data.status, "draft");
    assert.equal(unpub.body.data.youtubeVideoId, "abcDEF12345");

    const hiddenDetail = await request(app).get(
      "/api/v1/videos/plate-tectonics-lecture"
    );
    assert.equal(hiddenDetail.status, 404);

    const del = await request(app)
      .delete(`/api/v1/videos/${videoId}`)
      .set("Authorization", "Bearer tech-token");
    assert.equal(del.status, 200);
  });
});
