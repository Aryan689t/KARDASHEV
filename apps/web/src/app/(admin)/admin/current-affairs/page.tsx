import { redirect } from "next/navigation";
import { AdminArticlesManager } from "@/components/admin/admin-articles-manager";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminCurrentAffairsPage() {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  return <AdminArticlesManager />;
}
