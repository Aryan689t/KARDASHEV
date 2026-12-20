import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, FileText, Newspaper, Plus } from "lucide-react";
import { AdminLogoutButton } from "@/components/admin/admin-logout-button";
import { buttonVariants } from "@/components/ui/button";
import { getVerifiedAdminSession } from "@/lib/auth/admin-session";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const session = await getVerifiedAdminSession();

  if (session.status === "unauthenticated") {
    redirect("/admin/login");
  }

  if (session.status === "unauthorized") {
    return (
      <div className="max-w-xl border border-kardashev-black/15 bg-kardashev-offwhite p-6">
        <h1 className="font-display text-xl font-semibold text-kardashev-black">
          Access Restricted
        </h1>
        <p className="mt-2 text-sm text-[#595959]">{session.message}</p>
        <div className="mt-6">
          <AdminLogoutButton />
        </div>
      </div>
    );
  }

  if (session.status === "backend_unavailable") {
    return (
      <div className="max-w-xl border border-kardashev-black/15 bg-kardashev-offwhite p-6">
        <h1 className="font-display text-xl font-semibold text-kardashev-black">
          Backend Verification Unavailable
        </h1>
        <p className="mt-2 text-sm text-[#595959]">
          Signed in as{" "}
          <strong className="text-kardashev-black">
            {session.email ?? "unknown user"}
          </strong>
          , but the Express API could not be reached to verify your
          administrator profile and role.
        </p>
        <div className="mt-6">
          <AdminLogoutButton />
        </div>
      </div>
    );
  }

  const { admin } = session;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-kardashev-black/10 pb-6 sm:flex-row sm:items-center">
        <div>
          <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
            Signed in as {admin.role}
          </p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-tight text-kardashev-black">
            Welcome, {admin.fullName}
          </h1>
          {admin.email && (
            <p className="mt-1 text-sm text-[#595959]">{admin.email}</p>
          )}
        </div>

        <AdminLogoutButton />
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-6">
          <div className="flex items-center gap-2 text-kardashev-black">
            <Newspaper className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">
              Current Affairs CMS
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#595959]">
            Write, edit, categorize, publish, and unpublish Current Affairs
            articles.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/admin/current-affairs"
              className={buttonVariants({ size: "sm" })}
            >
              <span>Manage Articles</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/admin/current-affairs/new"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Article</span>
            </Link>
          </div>
        </div>

        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-6">
          <div className="flex items-center gap-2 text-kardashev-black">
            <FileText className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">
              Study Resources CMS
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#595959]">
            Add, edit, categorize, publish, and manage study resources and
            reference links.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/admin/study-resources"
              className={buttonVariants({ size: "sm" })}
            >
              <span>Manage Resources</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/admin/study-resources/new"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Resource</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
