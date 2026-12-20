import { Router, type RequestHandler } from "express";
import { createQuestionController } from "../controllers/question.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import {
  adminWriteLimiter,
  quizAttemptLimiter,
} from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import {
  questionService,
  type QuestionService,
} from "../services/question.service";
import { slugParamSchema, uuidParamSchema } from "../validators/common.validators";
import {
  checkQuestionAnswerBodySchema,
  createQuestionBodySchema,
  listAdminQuestionsQuerySchema,
  listPublicQuestionsQuerySchema,
  updateQuestionBodySchema,
} from "../validators/question.validators";

export function createQuestionRouter(
  service: QuestionService = questionService,
  authMiddleware: RequestHandler = authenticate
) {
  const router = Router();
  const controller = createQuestionController(service);
  const requireAdmin = [
    authMiddleware,
    authorize("educator", "technical_admin"),
  ];
  const requireAdminWrite = [...requireAdmin, adminWriteLimiter];

  // Admin routes (before /:slug)
  router.get(
    "/admin",
    ...requireAdmin,
    validate({ query: listAdminQuestionsQuerySchema }),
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
    validate({ body: createQuestionBodySchema }),
    controller.create
  );

  router.patch(
    "/:id",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema, body: updateQuestionBodySchema }),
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

  // Public read-only & answer-check routes (published questions only)
  router.get(
    "/",
    validate({ query: listPublicQuestionsQuerySchema }),
    controller.listPublic
  );

  router.get(
    "/:slug",
    validate({ params: slugParamSchema }),
    controller.getPublicBySlug
  );

  router.post(
    "/:slug/check",
    quizAttemptLimiter,
    validate({ params: slugParamSchema, body: checkQuestionAnswerBodySchema }),
    controller.checkPublicAnswer
  );

  return router;
}

export const questionRouter = createQuestionRouter();
