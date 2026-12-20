import { notFound, redirect } from "next/navigation";
import { VideoEditorForm } from "@/components/admin/video-editor-form";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";
import { getAdminVideoById } from "@/services/videos.service";

export const dynamic = "force-dynamic";

interface EditVideoPageProps {
  params: Promise<{ id: string }>;
}

export default async function EditVideoPage({ params }: EditVideoPageProps) {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  const { id } = await params;

  let video;
  try {
    video = await getAdminVideoById(session.accessToken, id);
  } catch {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
          Edit Video Lecture
        </h1>
        <p className="mt-1 text-sm text-[#595959]">
          Editing a published video preserves its published status until
          explicitly unpublished.
        </p>
      </div>
      <VideoEditorForm mode="edit" initialVideo={video} />
    </div>
  );
}
