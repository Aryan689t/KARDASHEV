import { redirect } from "next/navigation";
import { AdminEnquiriesManager } from "@/components/admin/admin-enquiries-manager";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminEnquiriesPage() {
  const session = await getVerifiedAdminSession();
  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }
  if (session.status !== "authenticated") {
    redirect("/admin");
  }

  return <AdminEnquiriesManager />;
}
