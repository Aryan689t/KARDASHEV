import type { NextFunction, Request, Response } from "express";
import type { PublishStatus } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";
import {
  articleService,
  type ArticleService,
  type CreateArticleInput,
  type UpdateArticleInput,
} from "../services/article.service";

export function createArticleController(
  service: ArticleService = articleService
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
        const result = await service.listPublishedArticles(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getPublicBySlug(req: Request, res: Response, next: NextFunction) {
      try {
        const article = await service.getPublishedArticleBySlug(
          String(req.params.slug)
        );
        res.status(200).json({ success: true, data: article });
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
        const result = await service.listAdminArticles(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getAdminById(req: Request, res: Response, next: NextFunction) {
      try {
        const article = await service.getAdminArticleById(String(req.params.id));
        res.status(200).json({ success: true, data: article });
      } catch (error) {
        next(error);
      }
    },

    async create(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.auth) {
          throw new AppError(401, "AUTH_REQUIRED", "Authentication required.");
        }
        // Author is always derived from req.auth.userId, never client body
        const article = await service.createArticle(
          req.body as CreateArticleInput,
          req.auth.userId
        );
        res.status(201).json({ success: true, data: article });
      } catch (error) {
        next(error);
      }
    },

    async update(req: Request, res: Response, next: NextFunction) {
      try {
        const article = await service.updateArticle(
          String(req.params.id),
          req.body as UpdateArticleInput
        );
        res.status(200).json({ success: true, data: article });
      } catch (error) {
        next(error);
      }
    },

    async publish(req: Request, res: Response, next: NextFunction) {
      try {
        const article = await service.publishArticle(String(req.params.id));
        res.status(200).json({ success: true, data: article });
      } catch (error) {
        next(error);
      }
    },

    async unpublish(req: Request, res: Response, next: NextFunction) {
      try {
        const article = await service.unpublishArticle(String(req.params.id));
        res.status(200).json({ success: true, data: article });
      } catch (error) {
        next(error);
      }
    },

    async archive(req: Request, res: Response, next: NextFunction) {
      try {
        const article = await service.archiveArticle(String(req.params.id));
        res.status(200).json({ success: true, data: article });
      } catch (error) {
        next(error);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction) {
      try {
        await service.deleteArticle(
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
        if (!service.restoreArticle) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Restore not supported.");
        }
        const article = await service.restoreArticle(String(req.params.id));
        res.status(200).json({ success: true, data: article });
      } catch (error) {
        next(error);
      }
    },

    async permanentRemove(req: Request, res: Response, next: NextFunction) {
      try {
        if (!service.permanentDeleteArticle) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Permanent delete not supported.");
        }
        await service.permanentDeleteArticle(String(req.params.id));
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
