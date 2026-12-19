import Link from "next/link";
import { ArrowRight, Mail, Play } from "lucide-react";
import { YOUTUBE_CHANNEL_URL } from "@/data/home-placeholders";

export function FinalCtaSection() {
  return (
    <section className="border-b border-kardashev-white/15 bg-kardashev-black text-kardashev-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="flex flex-col justify-between gap-10 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="font-serif text-lg italic text-kardashev-white/65">
              Continue Your Preparation
            </p>
            <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl">
              Explore structured study material or reach out to the academy.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-kardashev-white/70">
              Stay updated with new lectures on YouTube, read daily current
              affairs, or send an academic enquiry through our contact page.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 items-center gap-2 bg-kardashev-white px-6 text-sm font-medium text-kardashev-black transition-colors hover:bg-kardashev-offwhite"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Subscribe on YouTube</span>
            </a>
            <Link
              href="/contact"
              className="inline-flex h-11 items-center gap-2 border border-kardashev-white/30 px-6 text-sm font-medium text-kardashev-white transition-colors hover:bg-kardashev-white/10"
            >
              <Mail className="h-4 w-4" aria-hidden="true" />
              <span>Contact Academy</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
