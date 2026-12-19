"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Menu, X } from "lucide-react";
import { cn } from "@/lib/utils";

const LEARN_LINKS = [
  { label: "Current Affairs", href: "/current-affairs" },
  { label: "Study Resources", href: "/study-resources" },
  { label: "Practice", href: "/practice" },
];

const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "About", href: "/about" },
  { label: "Videos", href: "/videos" },
  { label: "Updates", href: "/updates" },
  { label: "Contact", href: "/contact" },
];

export function Navbar() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [learnOpen, setLearnOpen] = useState(false);
  const learnMenuRef = useRef<HTMLDivElement>(null);

  const isLearnActive = LEARN_LINKS.some((item) =>
    pathname.startsWith(item.href)
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setLearnOpen(false);
        setMobileOpen(false);
      }
    }

    function handleClickOutside(event: MouseEvent) {
      if (
        learnMenuRef.current &&
        !learnMenuRef.current.contains(event.target as Node)
      ) {
        setLearnOpen(false);
      }
    }

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  return (
    <header className="sticky top-0 z-40 border-b border-kardashev-black/10 bg-kardashev-offwhite/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link
          href="/"
          className="font-display text-lg font-semibold tracking-tight text-kardashev-black"
        >
          KARDASHEV
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-7 md:flex">
          <Link
            href="/"
            aria-current={pathname === "/" ? "page" : undefined}
            className={cn(
              "text-sm transition-colors hover:text-kardashev-black",
              pathname === "/"
                ? "font-medium text-kardashev-black"
                : "text-[#595959]"
            )}
          >
            Home
          </Link>

          <div
            ref={learnMenuRef}
            className="relative"
            onMouseEnter={() => setLearnOpen(true)}
            onMouseLeave={() => setLearnOpen(false)}
          >
            <button
              type="button"
              onClick={() => setLearnOpen((prev) => !prev)}
              className={cn(
                "inline-flex items-center gap-1 text-sm transition-colors hover:text-kardashev-black",
                isLearnActive
                  ? "font-medium text-kardashev-black"
                  : "text-[#595959]"
              )}
              aria-haspopup="true"
              aria-expanded={learnOpen}
            >
              Learn
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 transition-transform",
                  learnOpen && "rotate-180"
                )}
                aria-hidden="true"
              />
            </button>
            <div
              className={cn(
                "absolute left-0 top-full pt-2 transition-all",
                learnOpen
                  ? "visible opacity-100"
                  : "invisible opacity-0 pointer-events-none"
              )}
            >
              <div className="w-48 border border-kardashev-black/10 bg-kardashev-white p-1.5 shadow-sm">
                {LEARN_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setLearnOpen(false)}
                    aria-current={
                      pathname.startsWith(item.href) ? "page" : undefined
                    }
                    className={cn(
                      "block px-3 py-2 text-sm transition-colors hover:bg-kardashev-offwhite",
                      pathname.startsWith(item.href)
                        ? "font-medium text-kardashev-black"
                        : "text-[#595959]"
                    )}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
          </div>

          {NAV_LINKS.slice(1).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={pathname.startsWith(item.href) ? "page" : undefined}
              className={cn(
                "text-sm transition-colors hover:text-kardashev-black",
                pathname.startsWith(item.href)
                  ? "font-medium text-kardashev-black"
                  : "text-[#595959]"
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <button
          type="button"
          className="inline-flex items-center justify-center p-2 text-kardashev-black md:hidden"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile"
          className="border-t border-kardashev-black/10 bg-kardashev-white px-4 py-4 md:hidden"
        >
          <div className="flex flex-col gap-3">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="text-sm font-medium text-kardashev-black"
            >
              Home
            </Link>
            <div className="border-y border-kardashev-black/10 py-2">
              <p className="mb-1.5 text-xs uppercase tracking-wider text-kardashev-grey">
                Learn
              </p>
              <div className="flex flex-col gap-2 pl-2">
                {LEARN_LINKS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className="text-sm text-kardashev-black"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>
            {NAV_LINKS.slice(1).map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="text-sm text-kardashev-black"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </header>
  );
}
