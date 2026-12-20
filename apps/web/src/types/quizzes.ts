import type { ArticleCategoryDto, PublishStatus } from "./articles";
import type { QuestionDifficulty } from "./questions";

export type AttemptStatus = "in_progress" | "submitted" | "expired";

export interface PublishedQuizSummaryDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  durationMinutes: number | null;
  publishedAt: string | null;
  categories: Array<{
    category: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
  questionCount: number;
}

export interface PublishedQuizDetailDto extends PublishedQuizSummaryDto {
  instructions: string | null;
  creator: {
    id: string;
    fullName: string;
  };
}

export interface AdminQuizQuestionItemDto {
  quizId: string;
  questionId: string;
  displayOrder: number;
  marksOverride: string | number | null;
  negativeMarksOverride: string | number | null;
  question: {
    id: string;
    slug: string;
    questionText: string;
    difficulty: QuestionDifficulty;
    topic: string | null;
    marks: string | number;
    negativeMarks: string | number;
    status: PublishStatus;
  };
}

export interface AdminQuizDto {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  instructions: string | null;
  durationMinutes: number | null;
  status: PublishStatus;
  createdBy: string;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
  creator: {
    id: string;
    fullName: string;
  };
  categories: Array<{
    category: ArticleCategoryDto;
  }>;
  quizQuestions: AdminQuizQuestionItemDto[];
  _count: {
    attempts: number;
  };
}

export interface AttemptQuestionPublicDto {
  questionId: string;
  displayOrder: number;
  slug: string;
  questionText: string;
  difficulty: string;
  topic: string | null;
  marks: string;
  negativeMarks: string;
  options: Array<{
    id: string;
    optionText: string;
    displayOrder: number;
  }>;
}

export interface AttemptInProgressStateDto {
  attemptId: string;
  attemptCount?: number;
  status: "in_progress";
  startedAt: string;
  expiresAt: string;
  serverNow: string;
  quiz: {
    id: string;
    title: string;
    slug: string;
    description: string | null;
    instructions: string | null;
    durationMinutes: number;
  };
  questions: AttemptQuestionPublicDto[];
  savedAnswers: Record<string, string | null>;
}

export interface AttemptQuestionResultDto extends AttemptQuestionPublicDto {
  selectedOptionId: string | null;
  correctOptionId: string | null;
  isCorrect: boolean;
  marksAwarded: string;
  explanation: string | null;
}

export interface FinalizedAttemptResultDto {
  attemptId: string;
  attemptCount?: number;
  quizId: string;
  quizSlug: string;
  quizTitle: string;
  status: "submitted" | "expired";
  startedAt: string;
  expiresAt: string;
  submittedAt: string | null;
  score: string;
  maxScore: string;
  correctCount: number;
  incorrectCount: number;
  unattemptedCount: number;
  totalQuestions: number;
  breakdown: AttemptQuestionResultDto[];
}

export type AttemptStateDto =
  | AttemptInProgressStateDto
  | FinalizedAttemptResultDto;
