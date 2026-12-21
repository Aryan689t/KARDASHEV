import { Router, type RequestHandler } from "express";
import type { RateLimitRequestHandler } from "express-rate-limit";
import { createEnquiryController } from "../controllers/enquiry.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import {
  adminWriteLimiter,
  enquirySubmitLimiter,
} from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import {
  enquiryService,
  type EnquiryService,
} from "../services/enquiry.service";
import { uuidParamSchema } from "../validators/common.validators";
import {
  listAdminEnquiriesQuerySchema,
  submitEnquiryBodySchema,
  updateEnquiryStatusBodySchema,
} from "../validators/enquiry.validators";

export function createEnquiryRouter(
  service: EnquiryService = enquiryService,
  authMiddleware: RequestHandler = authenticate,
  submitLimiter: RateLimitRequestHandler = enquirySubmitLimiter
) {
  const router = Router();
  const controller = createEnquiryController(service);

  const requireAdmin = [
    authMiddleware,
    authorize("educator", "technical_admin"),
  ];
  const requireAdminWrite = [...requireAdmin, adminWriteLimiter];

  // Admin endpoints (registered first)
  router.get(
    "/admin",
    ...requireAdmin,
    validate({ query: listAdminEnquiriesQuerySchema }),
    controller.listAdmin
  );

  router.patch(
    "/:id/status",
    ...requireAdminWrite,
    validate({
      params: uuidParamSchema,
      body: updateEnquiryStatusBodySchema,
    }),
    controller.updateStatus
  );

  // Public enquiry submission
  router.post(
    "/",
    submitLimiter,
    validate({ body: submitEnquiryBodySchema }),
    controller.submit
  );

  return router;
}

export const enquiryRouter = createEnquiryRouter();
