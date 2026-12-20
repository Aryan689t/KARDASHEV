import type { NextFunction, Request, Response } from "express";
import type { PublishStatus, QuestionDifficulty } from "@prisma/client";
import { AppError } from "../middleware/errorHandler";
import {
  questionService,
  type CreateQuestionInput,
  type QuestionService,
  type UpdateQuestionInput,
} from "../services/question.service";

export function createQuestionController(
  service: QuestionService = questionService
) {
  return {
    async listPublic(req: Request, res: Response, next: NextFunction) {
      try {
        const query = req.query as unknown as {
          page: number;
          limit: number;
          category?: string;
          difficulty?: QuestionDifficulty;
          q?: string;
        };
        const result = await service.listPublishedQuestions(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getPublicBySlug(req: Request, res: Response, next: NextFunction) {
      try {
        const question = await service.getPublishedQuestionBySlug(
          String(req.params.slug)
        );
        res.status(200).json({ success: true, data: question });
      } catch (error) {
        next(error);
      }
    },

    async checkPublicAnswer(req: Request, res: Response, next: NextFunction) {
      try {
        const { selectedOptionId } = req.body as { selectedOptionId: string };
        const result = await service.checkPublicAnswer(
          String(req.params.slug),
          selectedOptionId
        );
        res.status(200).json({ success: true, data: result });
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
          difficulty?: QuestionDifficulty;
          categoryId?: string;
          q?: string;
        };
        const result = await service.listAdminQuestions(query);
        res.status(200).json({ success: true, data: result });
      } catch (error) {
        next(error);
      }
    },

    async getAdminById(req: Request, res: Response, next: NextFunction) {
      try {
        const question = await service.getAdminQuestionById(
          String(req.params.id)
        );
        res.status(200).json({ success: true, data: question });
      } catch (error) {
        next(error);
      }
    },

    async create(req: Request, res: Response, next: NextFunction) {
      try {
        if (!req.auth) {
          throw new AppError(401, "AUTH_REQUIRED", "Authentication required.");
        }
        const question = await service.createQuestion(
          req.body as CreateQuestionInput,
          req.auth.userId
        );
        res.status(201).json({ success: true, data: question });
      } catch (error) {
        next(error);
      }
    },

    async update(req: Request, res: Response, next: NextFunction) {
      try {
        const question = await service.updateQuestion(
          String(req.params.id),
          req.body as UpdateQuestionInput
        );
        res.status(200).json({ success: true, data: question });
      } catch (error) {
        next(error);
      }
    },

    async publish(req: Request, res: Response, next: NextFunction) {
      try {
        const question = await service.publishQuestion(String(req.params.id));
        res.status(200).json({ success: true, data: question });
      } catch (error) {
        next(error);
      }
    },

    async unpublish(req: Request, res: Response, next: NextFunction) {
      try {
        const question = await service.unpublishQuestion(String(req.params.id));
        res.status(200).json({ success: true, data: question });
      } catch (error) {
        next(error);
      }
    },

    async remove(req: Request, res: Response, next: NextFunction) {
      try {
        await (service.deleteQuestion as (id: string, actorId?: string) => Promise<unknown>)(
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
        if (!service.restoreQuestion) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Restore not supported.");
        }
        const question = await service.restoreQuestion(String(req.params.id));
        res.status(200).json({ success: true, data: question });
      } catch (error) {
        next(error);
      }
    },

    async permanentRemove(req: Request, res: Response, next: NextFunction) {
      try {
        if (!service.permanentDeleteQuestion) {
          throw new AppError(501, "NOT_IMPLEMENTED", "Permanent delete not supported.");
        }
        await service.permanentDeleteQuestion(String(req.params.id));
        res.status(200).json({
          success: true,
          data: { permanentlyDeleted: true },
        });
      } catch (error) {
        next(error);
      }
    },
  };
}
