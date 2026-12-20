-- CreateEnum
CREATE TYPE "QuestionDifficulty" AS ENUM ('foundation', 'moderate', 'advanced');

-- AlterEnum
ALTER TYPE "ContentType" ADD VALUE 'question';

-- AlterTable: add new Question Bank columns safely (nullable first for backfill)
ALTER TABLE "questions"
ADD COLUMN "created_by" UUID,
ADD COLUMN "difficulty" "QuestionDifficulty" NOT NULL DEFAULT 'moderate',
ADD COLUMN "published_at" TIMESTAMPTZ(6),
ADD COLUMN "slug" VARCHAR(280),
ADD COLUMN "status" "PublishStatus" NOT NULL DEFAULT 'draft',
ADD COLUMN "topic" VARCHAR(150),
ALTER COLUMN "quiz_id" DROP NOT NULL,
ALTER COLUMN "display_order" DROP NOT NULL;

-- Backfill slug and created_by for any existing questions
UPDATE "questions" q
SET
  "slug" = COALESCE(q."slug", 'question-' || q."id"::text),
  "created_by" = COALESCE(
    q."created_by",
    (SELECT z."created_by" FROM "quizzes" z WHERE z."id" = q."quiz_id")
  )
WHERE q."slug" IS NULL OR q."created_by" IS NULL;

-- Enforce NOT NULL after backfill
ALTER TABLE "questions"
ALTER COLUMN "slug" SET NOT NULL,
ALTER COLUMN "created_by" SET NOT NULL;

-- CreateTable
CREATE TABLE "quiz_questions" (
    "quiz_id" UUID NOT NULL,
    "question_id" UUID NOT NULL,
    "display_order" INTEGER NOT NULL,

    CONSTRAINT "quiz_questions_pkey" PRIMARY KEY ("quiz_id","question_id")
);

-- Backfill existing quiz-question associations into quiz_questions
INSERT INTO "quiz_questions" ("quiz_id", "question_id", "display_order")
SELECT "quiz_id", "id", "display_order"
FROM "questions"
WHERE "quiz_id" IS NOT NULL AND "display_order" IS NOT NULL
ON CONFLICT DO NOTHING;

-- CreateTable
CREATE TABLE "question_categories" (
    "question_id" UUID NOT NULL,
    "category_id" UUID NOT NULL,

    CONSTRAINT "question_categories_pkey" PRIMARY KEY ("question_id","category_id")
);

-- CreateIndex
CREATE INDEX "quiz_questions_question_id_idx" ON "quiz_questions"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "quiz_questions_quiz_id_display_order_key" ON "quiz_questions"("quiz_id", "display_order");

-- CreateIndex
CREATE INDEX "question_categories_category_id_idx" ON "question_categories"("category_id");

-- CreateIndex
CREATE UNIQUE INDEX "questions_slug_key" ON "questions"("slug");

-- CreateIndex
CREATE INDEX "questions_status_published_at_idx" ON "questions"("status", "published_at");

-- CreateIndex
CREATE INDEX "questions_difficulty_idx" ON "questions"("difficulty");

-- CreateIndex
CREATE INDEX "questions_created_by_idx" ON "questions"("created_by");

-- AddForeignKey
ALTER TABLE "questions" ADD CONSTRAINT "questions_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_questions" ADD CONSTRAINT "quiz_questions_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "quizzes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "quiz_questions" ADD CONSTRAINT "quiz_questions_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_categories" ADD CONSTRAINT "question_categories_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "question_categories" ADD CONSTRAINT "question_categories_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
