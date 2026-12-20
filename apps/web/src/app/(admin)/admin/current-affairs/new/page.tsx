import { redirect } from "next/navigation";
import { ArticleEditorForm } from "@/components/admin/article-editor-form";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function NewArticlePage() {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
          Create Current Affairs Article
        </h1>
        <p className="mt-1 text-sm text-[#595959]">
          New articles are saved as drafts until explicitly published.
        </p>
      </div>
      <ArticleEditorForm mode="create" />
    </div>
  );
}
