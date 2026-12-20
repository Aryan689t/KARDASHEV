import { notFound, redirect } from "next/navigation";
import { QuestionEditorForm } from "@/components/admin/question-editor-form";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";
import { getAdminQuestionById } from "@/services/questions.service";

export const dynamic = "force-dynamic";

interface EditQuestionPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditQuestionPage({
  params,
}: EditQuestionPageProps) {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  const { id } = await params;

  let question;
  try {
    question = await getAdminQuestionById(session.accessToken, id);
  } catch {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
          Edit Question
        </h1>
        <p className="mt-1 text-sm text-[#595959]">
          Editing a published question preserves its published status until
          explicitly unpublished.
        </p>
      </div>
      <QuestionEditorForm mode="edit" initialQuestion={question} />
    </div>
  );
}
