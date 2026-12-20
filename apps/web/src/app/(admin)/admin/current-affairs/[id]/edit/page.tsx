import { notFound, redirect } from "next/navigation";
import { ArticleEditorForm } from "@/components/admin/article-editor-form";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";
import { getAdminArticleById } from "@/services/articles.service";

export const dynamic = "force-dynamic";

interface EditArticlePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditArticlePage({ params }: EditArticlePageProps) {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  const { id } = await params;

  let article;
  try {
    article = await getAdminArticleById(session.accessToken, id);
  } catch {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
          Edit Current Affairs Article
        </h1>
        <p className="mt-1 text-sm text-[#595959]">
          Editing a published article preserves its published status until
          explicitly unpublished.
        </p>
      </div>
      <ArticleEditorForm mode="edit" initialArticle={article} />
    </div>
  );
}
