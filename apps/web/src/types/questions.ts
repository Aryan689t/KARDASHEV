import type { ArticleCategoryDto, PublishStatus } from "./articles";

export type QuestionDifficulty = "foundation" | "moderate" | "advanced";

export interface PublicQuestionOptionDto {
  id: string;
  optionText: string;
  displayOrder: number;
}

export interface PublicQuestionDto {
  id: string;
  slug: string;
  questionText: string;
  difficulty: QuestionDifficulty;
  topic: string | null;
  marks: string | number;
  negativeMarks: string | number;
  publishedAt: string | null;
  categories: Array<{
    category: {
      id: string;
      name: string;
      slug: string;
    };
  }>;
  options: PublicQuestionOptionDto[];
}

export interface CheckQuestionAnswerResultDto {
  questionId: string;
  selectedOptionId: string;
  isCorrect: boolean;
  correctOptionId: string | null;
  explanation: string | null;
}

export interface AdminQuestionOptionDto {
  id: string;
  optionText: string;
  isCorrect: boolean;
  displayOrder: number;
}

export interface AdminQuestionDto {
  id: string;
  quizId: string | null;
  slug: string;
  questionText: string;
  explanation: string | null;
  difficulty: QuestionDifficulty;
  topic: string | null;
  marks: string | number;
  negativeMarks: string | number;
  displayOrder: number | null;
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
  options: AdminQuestionOptionDto[];
}
