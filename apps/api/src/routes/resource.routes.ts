import { Router, type NextFunction, type Request, type RequestHandler, type Response } from "express";
import multer from "multer";
import { createResourceController } from "../controllers/resource.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import { AppError } from "../middleware/errorHandler";
import {
  adminWriteLimiter,
  pdfUploadLimiter,
} from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import {
  resourceService,
  type ResourceService,
} from "../services/resource.service";
import {
  MAX_PDF_UPLOAD_BYTES,
  storageService,
  type StorageService,
} from "../services/storage.service";
import { slugParamSchema, uuidParamSchema } from "../validators/common.validators";
import {
  createResourceBodySchema,
  listAdminResourcesQuerySchema,
  listPublicResourcesQuerySchema,
  restoreResourceVersionParamsSchema,
  updateResourceBodySchema,
} from "../validators/resource.validators";

const pdfUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_PDF_UPLOAD_BYTES,
    files: 1,
  },
}).single("file");

function handlePdfUpload(req: Request, res: Response, next: NextFunction): void {
  pdfUpload(req, res, (err: unknown) => {
    if (err instanceof multer.MulterError) {
      if (err.code === "LIMIT_FILE_SIZE") {
        next(
          new AppError(
            413,
            "PAYLOAD_TOO_LARGE",
            "File size exceeds the 20 MB maximum limit."
          )
        );
        return;
      }
      next(new AppError(400, "UPLOAD_ERROR", err.message));
      return;
    }
    if (err) {
      next(err);
      return;
    }
    next();
  });
}

export function createResourceRouter(
  service: ResourceService = resourceService,
  authMiddleware: RequestHandler = authenticate,
  storage: StorageService = storageService
) {
  const router = Router();
  const controller = createResourceController(service, storage);
  const requireAdmin = [
    authMiddleware,
    authorize("educator", "technical_admin"),
  ];
  const requireAdminWrite = [...requireAdmin, adminWriteLimiter];

  // Upload PDF to Supabase Storage (before /:slug)
  router.post(
    "/upload",
    ...requireAdmin,
    pdfUploadLimiter,
    handlePdfUpload,
    controller.uploadPdf
  );

  // Admin routes (before /:slug)
  router.get(
    "/admin",
    ...requireAdmin,
    validate({ query: listAdminResourcesQuerySchema }),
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
    validate({ body: createResourceBodySchema }),
    controller.create
  );

  router.patch(
    "/:id",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema, body: updateResourceBodySchema }),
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

  router.get(
    "/:id/versions",
    ...requireAdmin,
    validate({ params: uuidParamSchema }),
    controller.listVersions
  );

  router.post(
    "/:id/versions/:versionId/restore",
    ...requireAdminWrite,
    validate({ params: restoreResourceVersionParamsSchema }),
    controller.restoreVersion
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

  // Public read-only routes (published resources only)
  router.get(
    "/",
    validate({ query: listPublicResourcesQuerySchema }),
    controller.listPublic
  );

  router.get(
    "/:slug",
    validate({ params: slugParamSchema }),
    controller.getPublicBySlug
  );

  return router;
}

export const resourceRouter = createResourceRouter();
