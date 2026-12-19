import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { YOUTUBE_CHANNEL_URL } from "@/data/home-placeholders";

export function DigitalPresenceSection() {
  return (
    <section className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <div className="flex flex-col justify-between gap-8 border border-kardashev-black/15 bg-kardashev-white p-8 md:flex-row md:items-center md:p-10">
          <div className="max-w-2xl">
            <p className="font-serif text-lg italic text-[#595959]">
              Existing Digital Presence
            </p>
            <h2 className="mt-2 font-display text-2xl font-semibold tracking-tight text-kardashev-black sm:text-3xl">
              Kardashev SK Academy UPSC on YouTube
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#595959] sm:text-base">
              The academy builds upon its established YouTube channel (
              <span className="font-medium text-kardashev-black">
                @SATENDERGEOTECHUPSC
              </span>
              ), featuring an existing library of educational video lectures
              integrated directly into this platform.
            </p>
          </div>

          <div className="flex flex-wrap gap-4">
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={buttonVariants({ size: "lg" })}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Visit YouTube Channel</span>
            </a>
            <Link
              href="/contact"
              className={buttonVariants({ variant: "outline", size: "lg" })}
            >
              <span>Contact Academy</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
