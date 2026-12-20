import { Router, type RequestHandler } from "express";
import { createVideoController } from "../controllers/video.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import {
  adminWriteLimiter,
  youtubeSyncLimiter,
} from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import { videoService, type VideoService } from "../services/video.service";
import {
  youtubeSyncService,
  type YouTubeSyncService,
} from "../services/youtube-sync.service";
import { slugParamSchema, uuidParamSchema } from "../validators/common.validators";
import {
  createVideoBodySchema,
  listAdminVideosQuerySchema,
  listPublicVideosQuerySchema,
  updateVideoBodySchema,
} from "../validators/video.validators";

export function createVideoRouter(
  service: VideoService = videoService,
  authMiddleware: RequestHandler = authenticate,
  syncService: YouTubeSyncService = youtubeSyncService,
  syncLimiter: RequestHandler = youtubeSyncLimiter
) {
  const router = Router();
  const controller = createVideoController(service, syncService);
  const requireAdmin = [
    authMiddleware,
    authorize("educator", "technical_admin"),
  ];
  const requireAdminWrite = [...requireAdmin, adminWriteLimiter];

  // Admin routes (before /:slug)
  router.get(
    "/admin",
    ...requireAdmin,
    validate({ query: listAdminVideosQuerySchema }),
    controller.listAdmin
  );

  router.get(
    "/admin/:id",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.getAdminById
  );

  router.post(
    "/sync-youtube",
    ...requireAdmin,
    syncLimiter,
    controller.syncYouTube
  );

  router.post(
    "/",
    ...requireAdminWrite,
    validate({ body: createVideoBodySchema }),
    controller.create
  );

  router.patch(
    "/:id",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema, body: updateVideoBodySchema }),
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

  // Public read-only routes (published videos only)
  router.get(
    "/",
    validate({ query: listPublicVideosQuerySchema }),
    controller.listPublic
  );

  router.get(
    "/:slug",
    validate({ params: slugParamSchema }),
    controller.getPublicBySlug
  );

  return router;
}

export const videoRouter = createVideoRouter();
