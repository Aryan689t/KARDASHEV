import { redirect } from "next/navigation";
import { ResourceEditorForm } from "@/components/admin/resource-editor-form";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function NewResourcePage() {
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
          Create Study Resource
        </h1>
        <p className="mt-1 text-sm text-[#595959]">
          New resources are saved as drafts until explicitly published.
        </p>
      </div>
      <ResourceEditorForm mode="create" />
    </div>
  );
}
