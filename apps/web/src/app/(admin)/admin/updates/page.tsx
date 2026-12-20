import { redirect } from "next/navigation";
import { AdminUpdatesManager } from "@/components/admin/admin-updates-manager";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminUpdatesPage() {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  return <AdminUpdatesManager />;
}
