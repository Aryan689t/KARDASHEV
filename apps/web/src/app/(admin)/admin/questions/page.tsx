import { redirect } from "next/navigation";
import { AdminQuestionsManager } from "@/components/admin/admin-questions-manager";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminQuestionsPage() {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  return <AdminQuestionsManager />;
}
