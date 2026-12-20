import type { NextFunction, Request, Response } from "express";
import type { PublishStatus } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";
import {
  resourceService,
  type CreateResourceInput,
  type ResourceService,
  type UpdateResourceInput,
} from "../services/resource.service";
import { storageService, type StorageService } from "../services/storage.service";

export function createResourceController(
  service: ResourceService = resourceService,
  storage: StorageService = storageService
) {
  return {
    async listPublic(req: Request, res: Response, next: NextFunction) {
      try {
        const query = req.query as unknown as {
          page: number;
          limit: number;
          category?: string;
          fileType?: string;
          q?: string;
          sort: "latest" | "older";
        };
        const result = await service.listPublishedResources(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getPublicBySlug(req: Request, res: Response, next: NextFunction) {
      try {
        const resource = await service.getPublishedResourceBySlug(
          String(req.params.slug)
        );
        res.status(200).json({ success: true, data: resource });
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
          fileType?: string;
          q?: string;
        };
        const result = await service.listAdminResources(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getAdminById(req: Request, res: Response, next: NextFunction) {
      try {
        const resource = await service.getAdminResourceById(
          String(req.params.id)
        );
        res.status(200).json({ success: true, data: resource });
      } catch (error) {
        next(error);
      }
    },

    async create(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.auth) {
          throw new AppError(401, "AUTH_REQUIRED", "Authentication required.");
        }
        const resource = await service.createResource(
          req.body as CreateResourceInput,
          req.auth.userId
        );
        res.status(201).json({ success: true, data: resource });
      } catch (error) {
        next(error);
      }
    },

    async update(req: Request, res: Response, next: NextFunction) {
      try {
        const resource = await service.updateResource(
          String(req.params.id),
          req.body as UpdateResourceInput
        );
        res.status(200).json({ success: true, data: resource });
      } catch (error) {
        next(error);
      }
    },

    async publish(req: Request, res: Response, next: NextFunction) {
      try {
        const resource = await service.publishResource(String(req.params.id));
        res.status(200).json({ success: true, data: resource });
      } catch (error) {
        next(error);
      }
    },

    async unpublish(req: Request, res: Response, next: NextFunction) {
      try {
        const resource = await service.unpublishResource(
          String(req.params.id)
        );
        res.status(200).json({ success: true, data: resource });
      } catch (error) {
        next(error);
      }
    },

    async uploadPdf(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.file) {
          throw new AppError(
            400,
            "FILE_REQUIRED",
            "Please attach a PDF file under the 'file' field."
          );
        }

        const result = await storage.uploadPdf({
          buffer: req.file.buffer,
          originalname: req.file.originalname,
          mimetype: req.file.mimetype,
          size: req.file.size,
        });

        res.status(201).json({
          success: true,
          data: result,
        });
      } catch (error) {
        next(error);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction) {
      try {
        await service.deleteResource(String(req.params.id));
        res.status(200).json({
          success: true,
          data: { deleted: true },
        });
      } catch (error) {
        next(error);
      }
    },
  };
}
