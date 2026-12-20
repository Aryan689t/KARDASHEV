import { Router, type RequestHandler } from "express";
import { createUpdateController } from "../controllers/update.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { adminWriteLimiter } from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import { updateService, type UpdateService } from "../services/update.service";
import { slugParamSchema, uuidParamSchema } from "../validators/common.validators";
import {
  createUpdateBodySchema,
  listAdminUpdatesQuerySchema,
  listPublicUpdatesQuerySchema,
  updateUpdateBodySchema,
} from "../validators/update.validators";

export function createUpdateRouter(
  service: UpdateService = updateService,
  authMiddleware: RequestHandler = authenticate
) {
  const router = Router();
  const controller = createUpdateController(service);
  const requireAdmin = [
    authMiddleware,
    authorize("educator", "technical_admin"),
  ];
  const requireAdminWrite = [...requireAdmin, adminWriteLimiter];

  // Admin routes (before /:slug)
  router.get(
    "/admin",
    ...requireAdmin,
    validate({ query: listAdminUpdatesQuerySchema }),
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
    ...requireAdminWrite,
    validate({ body: createUpdateBodySchema }),
    controller.create
  );

  router.patch(
    "/:id",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema, body: updateUpdateBodySchema }),
    controller.update
  );

  router.patch(
    "/:id/publish",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema }),
    controller.publish
  );

  router.patch(
    "/:id/unpublish",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema }),
    controller.unpublish
  );

  router.post(
    "/:id/restore",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema }),
    controller.restore
  );

  router.delete(
    "/:id/permanent",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema }),
    controller.permanentRemove
  );

  router.delete(
    "/:id",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema }),
    controller.remove
  );

  // Public read-only routes (published updates only)
  router.get(
    "/",
    validate({ query: listPublicUpdatesQuerySchema }),
    controller.listPublic
  );

  router.get(
    "/:slug",
    validate({ params: slugParamSchema }),
    controller.getPublicBySlug
  );

  return router;
}

export const updateRouter = createUpdateRouter();
