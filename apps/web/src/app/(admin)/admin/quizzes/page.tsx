import { redirect } from "next/navigation";
import { AdminQuizzesManager } from "@/components/admin/admin-quizzes-manager";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminQuizzesPage() {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  return <AdminQuizzesManager />;
}
