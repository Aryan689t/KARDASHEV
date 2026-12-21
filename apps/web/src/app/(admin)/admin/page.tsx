import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  Bell,
  CheckSquare,
  Clock,
  FileText,
  Newspaper,
  Plus,
  Video,
} from "lucide-react";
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
          {session.reason ?? (
            <>
              Signed in as{" "}
              <strong className="text-kardashev-black">
                {session.email ?? "unknown user"}
              </strong>
              , but the Express API could not be reached to verify your
              administrator profile and role.
            </>
          )}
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

        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-6">
          <div className="flex items-center gap-2 text-kardashev-black">
            <Video className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">Videos CMS</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#595959]">
            Add, edit, categorize, publish, and manage YouTube lecture videos.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/admin/videos"
              className={buttonVariants({ size: "sm" })}
            >
              <span>Manage Videos</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/admin/videos/new"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Video</span>
            </Link>
          </div>
        </div>

        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-6">
          <div className="flex items-center gap-2 text-kardashev-black">
            <Bell className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">
              Exam Updates CMS
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#595959]">
            Publish and manage verified UPSC and State PCS notifications,
            deadlines, and official links.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/admin/updates"
              className={buttonVariants({ size: "sm" })}
            >
              <span>Manage Updates</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/admin/updates/new"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Update</span>
            </Link>
          </div>
        </div>

        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-6">
          <div className="flex items-center gap-2 text-kardashev-black">
            <CheckSquare className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">
              Question Bank CMS
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#595959]">
            Author, categorize, publish, and manage individual UPSC-style MCQ
            practice questions.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/admin/questions"
              className={buttonVariants({ size: "sm" })}
            >
              <span>Manage Questions</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/admin/questions/new"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Question</span>
            </Link>
          </div>
        </div>

        <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-6">
          <div className="flex items-center gap-2 text-kardashev-black">
            <Clock className="h-5 w-5" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold">
              Timed Mock Tests CMS
            </h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#595959]">
            Build, order, preview, and publish timed UPSC &amp; State PCS mock
            tests from the Question Bank.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              href="/admin/quizzes"
              className={buttonVariants({ size: "sm" })}
            >
              <span>Manage Mock Tests</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            <Link
              href="/admin/quizzes/new"
              className={buttonVariants({ variant: "outline", size: "sm" })}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>New Mock Test</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
