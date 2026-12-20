import type { NextFunction, Request, Response } from "express";
import type { PublishStatus } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";
import {
  quizAttemptService,
  type QuizAttemptService,
} from "../services/quiz-attempt.service";
import {
  quizService,
  type CreateQuizInput,
  type QuizService,
  type UpdateQuizInput,
} from "../services/quiz.service";

function extractAttemptToken(req: Request): string | undefined {
  const header = req.header("x-attempt-token");
  return header?.trim() || undefined;
}

export function createQuizController(
  service: QuizService = quizService,
  attemptService: QuizAttemptService = quizAttemptService
) {
  return {
    async listPublic(req: Request, res: Response, next: NextFunction) {
      try {
        const query = req.query as unknown as {
          page: number;
          limit: number;
          category?: string;
          q?: string;
        };
        const result = await service.listPublishedQuizzes(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getPublicBySlug(req: Request, res: Response, next: NextFunction) {
      try {
        const quiz = await service.getPublishedQuizBySlug(
          String(req.params.slug)
        );
        res.status(200).json({ success: true, data: quiz });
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
        const result = await service.listAdminQuizzes(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getAdminById(req: Request, res: Response, next: NextFunction) {
      try {
        const quiz = await service.getAdminQuizById(String(req.params.id));
        res.status(200).json({ success: true, data: quiz });
      } catch (error) {
        next(error);
      }
    },

    async create(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.auth) {
          throw new AppError(401, "AUTH_REQUIRED", "Authentication required.");
        }
        const quiz = await service.createQuiz(
          req.body as CreateQuizInput,
          req.auth.userId
        );
        res.status(201).json({ success: true, data: quiz });
      } catch (error) {
        next(error);
      }
    },

    async update(req: Request, res: Response, next: NextFunction) {
      try {
        const quiz = await service.updateQuiz(
          String(req.params.id),
          req.body as UpdateQuizInput
        );
        res.status(200).json({ success: true, data: quiz });
      } catch (error) {
        next(error);
      }
    },

    async publish(req: Request, res: Response, next: NextFunction) {
      try {
        const quiz = await service.publishQuiz(String(req.params.id));
        res.status(200).json({ success: true, data: quiz });
      } catch (error) {
        next(error);
      }
    },

    async unpublish(req: Request, res: Response, next: NextFunction) {
      try {
        const quiz = await service.unpublishQuiz(String(req.params.id));
        res.status(200).json({ success: true, data: quiz });
      } catch (error) {
        next(error);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction) {
      try {
        await (service.deleteQuiz as (id: string, actorId?: string) => Promise<unknown>)(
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
        if (!service.restoreQuiz) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Restore not supported.");
        }
        const quiz = await service.restoreQuiz(String(req.params.id));
        res.status(200).json({ success: true, data: quiz });
      } catch (error) {
        next(error);
      }
    },

    async permanentRemove(req: Request, res: Response, next: NextFunction) {
      try {
        if (!service.permanentDeleteQuiz) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Permanent delete not supported.");
        }
        await service.permanentDeleteQuiz(String(req.params.id));
        res.status(200).json({
          success: true,
          data: { permanentlyDeleted: true },
        });
      } catch (error) {
        next(error);
      }
    },

    async startAttempt(req: Request, res: Response, next: NextFunction) {
      try {
        const started = await attemptService.startAttempt(
          String(req.params.slug)
        );
        res.status(201).json({ success: true, data: started });
      } catch (error) {
        next(error);
      }
    },

    async getAttemptState(req: Request, res: Response, next: NextFunction) {
      try {
        const state = await attemptService.getAttemptState(
          String(req.params.attemptId),
          extractAttemptToken(req)
        );
        res.status(200).json({ success: true, data: state });
      } catch (error) {
        next(error);
      }
    },

    async saveAttemptAnswer(req: Request, res: Response, next: NextFunction) {
      try {
        const body = req.body as {
          questionId: string;
          selectedOptionId: string | null;
        };
        const saved = await attemptService.saveAnswer(
          String(req.params.attemptId),
          extractAttemptToken(req),
          body
        );
        res.status(200).json({ success: true, data: saved });
      } catch (error) {
        next(error);
      }
    },

    async submitAttempt(req: Request, res: Response, next: NextFunction) {
      try {
        const result = await attemptService.finalizeAttempt(
          String(req.params.attemptId),
          extractAttemptToken(req),
          "submit"
        );
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },
  };
}
