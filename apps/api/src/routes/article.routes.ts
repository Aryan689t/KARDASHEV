import { Router, type RequestHandler } from "express";
import { createArticleController } from "../controllers/article.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { validate } from "../middleware/validate";
import { articleService, type ArticleService } from "../services/article.service";
import {
  createArticleBodySchema,
  listAdminArticlesQuerySchema,
  listPublicArticlesQuerySchema,
  updateArticleBodySchema,
} from "../validators/article.validators";
import { slugParamSchema, uuidParamSchema } from "../validators/common.validators";

export function createArticleRouter(
  service: ArticleService = articleService,
  authMiddleware: RequestHandler = authenticate
) {
  const router = Router();
  const controller = createArticleController(service);
  const requireAdmin = [
    authMiddleware,
    authorize("educator", "technical_admin"),
  ];

  // Admin routes (registered before /:slug to avoid route collision)
  router.get(
    "/admin",
    ...requireAdmin,
    validate({ query: listAdminArticlesQuerySchema }),
    controller.listAdmin
  );

  router.get(
    "/admin/:id",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.getAdminById
  );

  router.post(
    "/",
    ...requireAdmin,
    validate({ body: createArticleBodySchema }),
    controller.create
  );

  router.post(
    "/admin",
    ...requireAdmin,
    validate({ body: createArticleBodySchema }),
    controller.create
  );

  router.patch(
    "/:id",
    ...requireAdmin,
    validate({ params: uuidParamSchema, body: updateArticleBodySchema }),
    controller.update
  );

  router.patch(
    "/admin/:id",
    ...requireAdmin,
    validate({ params: uuidParamSchema, body: updateArticleBodySchema }),
    controller.update
  );

  router.patch(
    "/:id/publish",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.publish
  );

  router.patch(
    "/admin/:id/publish",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.publish
  );

  router.patch(
    "/:id/unpublish",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.unpublish
  );

  router.patch(
    "/admin/:id/unpublish",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.unpublish
  );

  router.patch(
    "/:id/archive",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.archive
  );

  router.patch(
    "/admin/:id/archive",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.archive
  );

  router.delete(
    "/:id",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.remove
  );

  router.delete(
    "/admin/:id",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.remove
  );

  // Public read-only routes (published articles only)
  router.get(
    "/",
    validate({ query: listPublicArticlesQuerySchema }),
    controller.listPublic
  );

  router.get(
    "/:slug",
    validate({ params: slugParamSchema }),
    controller.getPublicBySlug
  );

  return router;
}

export const articleRouter = createArticleRouter();
