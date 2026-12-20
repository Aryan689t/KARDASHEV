import { Router, type RequestHandler } from "express";
import { createQuizController } from "../controllers/quiz.controller";
import { authenticate } from "../middleware/authenticate";
import { authorize } from "../middleware/authorize";
import {
  adminWriteLimiter,
  quizAttemptLimiter,
} from "../middleware/rateLimit";
import { validate } from "../middleware/validate";
import {
  quizAttemptService,
  type QuizAttemptService,
} from "../services/quiz-attempt.service";
import { quizService, type QuizService } from "../services/quiz.service";
import { slugParamSchema, uuidParamSchema } from "../validators/common.validators";
import {
  attemptIdParamSchema,
  createQuizBodySchema,
  listAdminQuizzesQuerySchema,
  listPublicQuizzesQuerySchema,
  saveAttemptAnswerBodySchema,
  updateQuizBodySchema,
} from "../validators/quiz.validators";

export function createQuizRouter(
  service: QuizService = quizService,
  authMiddleware: RequestHandler = authenticate,
  attemptService: QuizAttemptService = quizAttemptService
) {
  const router = Router();
  const controller = createQuizController(service, attemptService);
  const requireAdmin = [
    authMiddleware,
    authorize("educator", "technical_admin"),
  ];
  const requireAdminWrite = [...requireAdmin, adminWriteLimiter];

  // Admin routes (before /:slug)
  router.get(
    "/admin",
    ...requireAdmin,
    validate({ query: listAdminQuizzesQuerySchema }),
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
    validate({ body: createQuizBodySchema }),
    controller.create
  );

  router.patch(
    "/:id",
    ...requireAdminWrite,
    validate({ params: uuidParamSchema, body: updateQuizBodySchema }),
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

  // Attempt routes (before /:slug)
  router.get(
    "/attempts/:attemptId",
    validate({ params: attemptIdParamSchema }),
    controller.getAttemptState
  );

  router.put(
    "/attempts/:attemptId/answers",
    quizAttemptLimiter,
    validate({
      params: attemptIdParamSchema,
      body: saveAttemptAnswerBodySchema,
    }),
    controller.saveAttemptAnswer
  );

  router.post(
    "/attempts/:attemptId/submit",
    quizAttemptLimiter,
    validate({ params: attemptIdParamSchema }),
    controller.submitAttempt
  );

  // Public mock test routes (published tests only)
  router.get(
    "/",
    validate({ query: listPublicQuizzesQuerySchema }),
    controller.listPublic
  );

  router.get(
    "/:slug",
    validate({ params: slugParamSchema }),
    controller.getPublicBySlug
  );

  router.post(
    "/:slug/attempts",
    quizAttemptLimiter,
    validate({ params: slugParamSchema }),
    controller.startAttempt
  );

  return router;
}

export const quizRouter = createQuizRouter();
