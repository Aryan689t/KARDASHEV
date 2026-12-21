import type { NextFunction, Request, Response } from "express";
import type { ContentType } from "@prisma/client";
import {
  categoryService,
  type CategoryService,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from "../services/category.service";

export function createCategoryController(
  service: CategoryService = categoryService
) {
  return {
    async listPublic(req: Request, res: Response, next: NextFunction) {
      try {
        const contentType = req.query.contentType as ContentType | undefined;
        const limit = req.query.limit as number | undefined;
        const categories = await service.listCategories({
          contentType,
          includeInactive: false,
          ...(limit !== undefined ? { limit } : {}),
        });
        res.status(200).json({ success: true, data: categories });
      } catch (error) {
        next(error);
      }
    },

    async listAdmin(req: Request, res: Response, next: NextFunction) {
      try {
        const contentType = req.query.contentType as ContentType | undefined;
        const limit = req.query.limit as number | undefined;
        const categories = await service.listCategories({
          contentType,
          includeInactive: true,
          ...(limit !== undefined ? { limit } : {}),
        });
        res.status(200).json({ success: true, data: categories });
      } catch (error) {
        next(error);
      }
    },

    async create(req: Request, res: Response, next: NextFunction) {
      try {
        const category = await service.createCategory(
          req.body as CreateCategoryInput
        );
        res.status(201).json({ success: true, data: category });
      } catch (error) {
        next(error);
      }
    },

    async update(req: Request, res: Response, next: NextFunction) {
      try {
        const category = await service.updateCategory(
          String(req.params.id),
          req.body as UpdateCategoryInput
        );
        res.status(200).json({ success: true, data: category });
      } catch (error) {
        next(error);
      }
    },

    async updateStatus(req: Request, res: Response, next: NextFunction) {
      try {
        const { isActive } = req.body as { isActive: boolean };
        const category = await service.setCategoryStatus(
          String(req.params.id),
          isActive
        );
        res.status(200).json({ success: true, data: category });
      } catch (error) {
        next(error);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction) {
      try {
        await service.deleteCategory(String(req.params.id));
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
