-- Enable Row Level Security (RLS) on all 20 tables in the public schema.
-- Safe and idempotent when RLS is already enabled via the Supabase Dashboard.
-- No FORCE ROW LEVEL SECURITY and no permissive policies are added:
-- Supabase anon/authenticated PostgREST access is denied by default,
-- while Prisma's postgres role (rolbypassrls = true) retains full backend access.

ALTER TABLE "public"."_prisma_migrations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."article_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."articles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."enquiries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."question_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."question_options" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."quiz_answers" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."quiz_attempts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."quiz_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."quiz_questions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."quizzes" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."resource_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."resources" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."update_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."updates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."video_categories" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "public"."videos" ENABLE ROW LEVEL SECURITY;
