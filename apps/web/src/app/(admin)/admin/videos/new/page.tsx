import { redirect } from "next/navigation";
import { VideoEditorForm } from "@/components/admin/video-editor-form";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function NewVideoPage() {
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
          Add Video Lecture
        </h1>
        <p className="mt-1 text-sm text-[#595959]">
          New videos are saved as drafts until explicitly published.
        </p>
      </div>
      <VideoEditorForm mode="create" />
    </div>
  );
}
