import { notFound, redirect } from "next/navigation";
import { UpdateEditorForm } from "@/components/admin/update-editor-form";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";
import { getAdminUpdateById } from "@/services/updates.service";

export const dynamic = "force-dynamic";

interface EditUpdatePageProps {
  params: Promise<{ id: string }>;
}

export default async function EditUpdatePage({ params }: EditUpdatePageProps) {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  const { id } = await params;

  let update;
  try {
    update = await getAdminUpdateById(session.accessToken, id);
  } catch {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
          Edit Exam Update
        </h1>
        <p className="mt-1 text-sm text-[#595959]">
          Editing a published update preserves its published status until
          explicitly unpublished.
        </p>
      </div>
      <UpdateEditorForm mode="edit" initialUpdate={update} />
    </div>
  );
}
