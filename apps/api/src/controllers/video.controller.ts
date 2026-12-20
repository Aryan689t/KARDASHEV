import type { NextFunction, Request, Response } from "express";
import type { PublishStatus } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";
import {
  videoService,
  type CreateVideoInput,
  type UpdateVideoInput,
  type VideoService,
} from "../services/video.service";
import {
  youtubeSyncService,
  type YouTubeSyncService,
} from "../services/youtube-sync.service";

export function createVideoController(
  service: VideoService = videoService,
  syncService: YouTubeSyncService = youtubeSyncService
) {
  return {
    async listPublic(req: Request, res: Response, next: NextFunction) {
      try {
        const query = req.query as unknown as {
          page: number;
          limit: number;
          category?: string;
          q?: string;
          sort: "latest" | "older";
        };
        const result = await service.listPublishedVideos(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getPublicBySlug(req: Request, res: Response, next: NextFunction) {
      try {
        const video = await service.getPublishedVideoBySlug(
          String(req.params.slug)
        );
        res.status(200).json({ success: true, data: video });
      } catch (error) {
        next(error);
      }
    },

    async listAdmin(req: Request, res: Response, next: NextFunction) {
      try {
        const query = req.query as unknown as {
          page: number;
          limit: number;
          status?: PublishStatus;
          categoryId?: string;
          q?: string;
        };
        const result = await service.listAdminVideos(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getAdminById(req: Request, res: Response, next: NextFunction) {
      try {
        const video = await service.getAdminVideoById(String(req.params.id));
        res.status(200).json({ success: true, data: video });
      } catch (error) {
        next(error);
      }
    },

    async create(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.auth) {
          throw new AppError(401, "AUTH_REQUIRED", "Authentication required.");
        }
        const video = await service.createVideo(
          req.body as CreateVideoInput,
          req.auth.userId
        );
        res.status(201).json({ success: true, data: video });
      } catch (error) {
        next(error);
      }
    },

    async update(req: Request, res: Response, next: NextFunction) {
      try {
        const video = await service.updateVideo(
          String(req.params.id),
          req.body as UpdateVideoInput
        );
        res.status(200).json({ success: true, data: video });
      } catch (error) {
        next(error);
      }
    },

    async publish(req: Request, res: Response, next: NextFunction) {
      try {
        const video = await service.publishVideo(String(req.params.id));
        res.status(200).json({ success: true, data: video });
      } catch (error) {
        next(error);
      }
    },

    async unpublish(req: Request, res: Response, next: NextFunction) {
      try {
        const video = await service.unpublishVideo(String(req.params.id));
        res.status(200).json({ success: true, data: video });
      } catch (error) {
        next(error);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction) {
      try {
        await (service.deleteVideo as (id: string, actorId?: string) => Promise<unknown>)(
          String(req.params.id),
          req.auth?.userId
        );
        res.status(200).json({
          success: true,
          data: { deleted: true, archived: true },
        });
      } catch (error) {
        next(error);
      }
    },

    async restore(req: Request, res: Response, next: NextFunction) {
      try {
        if (!service.restoreVideo) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Restore not supported.");
        }
        const video = await service.restoreVideo(String(req.params.id));
        res.status(200).json({ success: true, data: video });
      } catch (error) {
        next(error);
      }
    },

    async permanentRemove(req: Request, res: Response, next: NextFunction) {
      try {
        if (!service.permanentDeleteVideo) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Permanent delete not supported.");
        }
        await service.permanentDeleteVideo(String(req.params.id));
        res.status(200).json({
          success: true,
          data: { permanentlyDeleted: true },
        });
      } catch (error) {
        next(error);
      }
    },

    async syncYouTube(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.auth) {
          throw new AppError(401, "AUTH_REQUIRED", "Authentication required.");
        }
        const result = await syncService.syncChannelVideos(req.auth.userId);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },
  };
}
