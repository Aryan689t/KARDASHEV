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
        const resource = await (
          service.updateResource as (
            id: string,
            input: UpdateResourceInput,
            actorId?: string
          ) => Promise<unknown>
        )(
          String(req.params.id),
          req.body as UpdateResourceInput,
          req.auth?.userId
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
        await (
          service.deleteResource as (
            id: string,
            actorId?: string
          ) => Promise<unknown>
        )(String(req.params.id), req.auth?.userId);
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
        if (!service.restoreResource) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Restore not supported.");
        }
        const resource = await service.restoreResource(String(req.params.id));
        res.status(200).json({ success: true, data: resource });
      } catch (error) {
        next(error);
      }
    },

    async permanentRemove(req: Request, res: Response, next: NextFunction) {
      try {
        if (!service.permanentDeleteResource) {
          throw new AppError(
            501,
            "NOT_IMPLEMENTED",
            "Permanent delete not supported."
          );
        }
        await service.permanentDeleteResource(String(req.params.id));
        res.status(200).json({
          success: true,
          data: { permanentlyDeleted: true },
        });
      } catch (error) {
        next(error);
      }
    },

    async listVersions(req: Request, res: Response, next: NextFunction) {
      try {
        if (!service.listResourceVersions) {
          throw new AppError(
            501,
            "NOT_IMPLEMENTED",
            "Version history not supported."
          );
        }
        const versions = await service.listResourceVersions(
          String(req.params.id)
        );
        res.status(200).json({ success: true, data: { items: versions } });
      } catch (error) {
        next(error);
      }
    },

    async restoreVersion(req: Request, res: Response, next: NextFunction) {
      try {
        if (!service.restoreResourceVersion) {
          throw new AppError(
            501,
            "NOT_IMPLEMENTED",
            "Version restore not supported."
          );
        }
        const resource = await service.restoreResourceVersion(
          String(req.params.id),
          String(req.params.versionId)
        );
        res.status(200).json({ success: true, data: resource });
      } catch (error) {
        next(error);
      }
    },
  };
}
