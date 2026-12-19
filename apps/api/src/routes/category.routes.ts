import { Router, type RequestHandler } from "express";
import { createCategoryController } from "../controllers/category.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { categoryService, type CategoryService } from "../services/category.service";
import {
  createCategoryBodySchema,
  listCategoriesQuerySchema,
  updateCategoryBodySchema,
  updateCategoryStatusBodySchema,
} from "../validators/category.validators";
import { uuidParamSchema } from "../validators/common.validators";

export function createCategoryRouter(
  service: CategoryService = categoryService,
  authMiddleware: RequestHandler = authenticate
) {
  const router = Router();
  const controller = createCategoryController(service);
  const requireAdmin = [
    authMiddleware,
    authorize("educator", "technical_admin"),
  ];

  // Public
  router.get(
    "/",
    validate({ query: listCategoriesQuerySchema }),
    controller.listPublic
  );

  // Admin
  router.get(
    "/admin",
    ...requireAdmin,
    validate({ query: listCategoriesQuerySchema }),
    controller.listAdmin
  );

  router.post(
    "/",
    ...requireAdmin,
    validate({ body: createCategoryBodySchema }),
    controller.create
  );

  router.patch(
    "/:id",
    ...requireAdmin,
    validate({ params: uuidParamSchema, body: updateCategoryBodySchema }),
    controller.update
  );

  router.patch(
    "/:id/status",
    ...requireAdmin,
    validate({ params: uuidParamSchema, body: updateCategoryStatusBodySchema }),
    controller.updateStatus
  );

  router.delete(
    "/:id",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.remove
  );

  return router;
}

export const categoryRouter = createCategoryRouter();
