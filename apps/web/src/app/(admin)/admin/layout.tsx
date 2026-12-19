import Link from "next/link";

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="min-h-screen bg-kardashev-white text-kardashev-black">
      <header className="border-b border-kardashev-black/10 px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="font-display text-base font-semibold tracking-tight">
              KARDASHEV ADMIN
            </span>
            <span className="border border-kardashev-black/15 px-2 py-0.5 text-xs text-kardashev-grey">
              Phase 1 Shell
            </span>
          </div>
          <Link
            href="/"
            className="text-sm text-kardashev-grey transition-colors hover:text-kardashev-black"
          >
            View Public Site
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-6 py-10">{children}</main>
    </div>
  );
}
