import { redirect } from "next/navigation";
import { AdminVideosManager } from "@/components/admin/admin-videos-manager";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminVideosPage() {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  return <AdminVideosManager />;
}
