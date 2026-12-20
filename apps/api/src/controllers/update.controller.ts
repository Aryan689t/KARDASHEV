import type { NextFunction, Request, Response } from "express";
import type { PublishStatus } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";
import {
  updateService,
  type CreateUpdateInput,
  type UpdateService,
  type UpdateUpdateInput,
} from "../services/update.service";

export function createUpdateController(service: UpdateService = updateService) {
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
        const result = await service.listPublishedUpdates(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getPublicBySlug(req: Request, res: Response, next: NextFunction) {
      try {
        const update = await service.getPublishedUpdateBySlug(
          String(req.params.slug)
        );
        res.status(200).json({ success: true, data: update });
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
        const result = await service.listAdminUpdates(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getAdminById(req: Request, res: Response, next: NextFunction) {
      try {
        const update = await service.getAdminUpdateById(String(req.params.id));
        res.status(200).json({ success: true, data: update });
      } catch (error) {
        next(error);
      }
    },

    async create(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.auth) {
          throw new AppError(401, "AUTH_REQUIRED", "Authentication required.");
        }
        const update = await service.createUpdate(
          req.body as CreateUpdateInput,
          req.auth.userId
        );
        res.status(201).json({ success: true, data: update });
      } catch (error) {
        next(error);
      }
    },

    async update(req: Request, res: Response, next: NextFunction) {
      try {
        const update = await service.updateUpdate(
          String(req.params.id),
          req.body as UpdateUpdateInput
        );
        res.status(200).json({ success: true, data: update });
      } catch (error) {
        next(error);
      }
    },

    async publish(req: Request, res: Response, next: NextFunction) {
      try {
        const update = await service.publishUpdate(String(req.params.id));
        res.status(200).json({ success: true, data: update });
      } catch (error) {
        next(error);
      }
    },

    async unpublish(req: Request, res: Response, next: NextFunction) {
      try {
        const update = await service.unpublishUpdate(String(req.params.id));
        res.status(200).json({ success: true, data: update });
      } catch (error) {
        next(error);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction) {
      try {
        await (service.deleteUpdate as (id: string, actorId?: string) => Promise<unknown>)(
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
        if (!service.restoreUpdate) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Restore not supported.");
        }
        const update = await service.restoreUpdate(String(req.params.id));
        res.status(200).json({ success: true, data: update });
      } catch (error) {
        next(error);
      }
    },

    async permanentRemove(req: Request, res: Response, next: NextFunction) {
      try {
        if (!service.permanentDeleteUpdate) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Permanent delete not supported.");
        }
        await service.permanentDeleteUpdate(String(req.params.id));
        res.status(200).json({
          success: true,
          data: { permanentlyDeleted: true },
        });
      } catch (error) {
        next(error);
      }
    },
  };
}
