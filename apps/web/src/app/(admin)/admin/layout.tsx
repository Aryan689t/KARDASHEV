import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: {
    default: "Admin Dashboard",
    template: "%s | Kardashev Admin",
  },
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-kardashev-white text-kardashev-black">
      <header className="border-b border-kardashev-black/10 px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link
              href="/admin"
              className="font-display text-base font-semibold tracking-tight"
            >
              KARDASHEV ADMIN
            </Link>
            <nav aria-label="Admin" className="flex items-center gap-5 text-sm">
              <Link
                href="/admin"
                className="text-[#595959] transition-colors hover:text-kardashev-black"
              >
                Overview
              </Link>
              <Link
                href="/admin/current-affairs"
                className="text-[#595959] transition-colors hover:text-kardashev-black"
              >
                Current Affairs
              </Link>
              <Link
                href="/admin/study-resources"
                className="text-[#595959] transition-colors hover:text-kardashev-black"
              >
                Study Resources
              </Link>
              <Link
                href="/admin/videos"
                className="text-[#595959] transition-colors hover:text-kardashev-black"
              >
                Videos
              </Link>
              <Link
                href="/admin/updates"
                className="text-[#595959] transition-colors hover:text-kardashev-black"
              >
                Exam Updates
              </Link>
              <Link
                href="/admin/questions"
                className="text-[#595959] transition-colors hover:text-kardashev-black"
              >
                Question Bank
              </Link>
              <Link
                href="/admin/quizzes"
                className="text-[#595959] transition-colors hover:text-kardashev-black"
              >
                Mock Tests
              </Link>
              <Link
                href="/admin/backups"
                className="text-[#595959] transition-colors hover:text-kardashev-black"
              >
                Backups
              </Link>
              <Link
                href="/admin/enquiries"
                className="text-[#595959] transition-colors hover:text-kardashev-black"
              >
                Enquiries
              </Link>
            </nav>
          </div>
          <Link
            href="/"
            className="text-sm text-[#595959] transition-colors hover:text-kardashev-black"
          >
            View Public Site
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </div>
  );
}
