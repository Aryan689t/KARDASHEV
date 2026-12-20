import { notFound, redirect } from "next/navigation";
import { ResourceEditorForm } from "@/components/admin/resource-editor-form";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";
import { getAdminResourceById } from "@/services/resources.service";

export const dynamic = "force-dynamic";

interface EditResourcePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditResourcePage({
  params,
}: EditResourcePageProps) {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  const { id } = await params;

  let resource;
  try {
    resource = await getAdminResourceById(session.accessToken, id);
  } catch {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
          Edit Study Resource
        </h1>
        <p className="mt-1 text-sm text-[#595959]">
          Editing a published resource preserves its published status until
          explicitly unpublished.
        </p>
      </div>
      <ResourceEditorForm mode="edit" initialResource={resource} />
    </div>
  );
}
