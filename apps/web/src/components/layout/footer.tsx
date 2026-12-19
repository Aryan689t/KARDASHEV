import Link from "next/link";
import { ArrowUpRight, Play } from "lucide-react";
import { YOUTUBE_CHANNEL_URL } from "@/data/home-placeholders";

const FOOTER_LINKS = [
  { label: "About", href: "/about" },
  { label: "Current Affairs", href: "/current-affairs" },
  { label: "Study Resources", href: "/study-resources" },
  { label: "Videos", href: "/videos" },
  { label: "Updates", href: "/updates" },
  { label: "Practice", href: "/practice" },
  { label: "Contact", href: "/contact" },
];

export function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-kardashev-black text-kardashev-white">
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-start">
          <div className="max-w-sm">
            <Link
              href="/"
              className="font-display text-lg font-semibold tracking-tight text-kardashev-white"
            >
              Kardashev SK Academy
            </Link>
            <p className="mt-2 font-serif text-base italic text-kardashev-white/75">
              Think. Lead. Transform.
            </p>
            <p className="mt-2 text-sm leading-relaxed text-kardashev-white/70">
              UPSC CSE &amp; State PCS educational platform built around the
              teaching and content of Satender Sir.
            </p>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:gap-12">
            <nav aria-label="Footer">
              <p className="text-xs font-medium uppercase tracking-widest text-kardashev-white/60">
                Explore
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-x-8 gap-y-2.5 text-sm">
                {FOOTER_LINKS.map((item) => (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      className="text-kardashev-white/75 transition-colors hover:text-kardashev-white"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            <div>
              <p className="text-xs font-medium uppercase tracking-widest text-kardashev-white/60">
                Channel
              </p>
              <a
                href={YOUTUBE_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-2 text-sm text-kardashev-white/80 transition-colors hover:text-kardashev-white"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>YouTube (@SATENDERGEOTECHUPSC)</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t border-kardashev-white/15 pt-6 text-xs text-kardashev-white/60">
          <p>
            &copy; {currentYear} Kardashev SK Academy. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
