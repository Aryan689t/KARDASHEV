import Link from "next/link";
import { ArrowRight, ArrowUpRight, Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { YOUTUBE_CHANNEL_URL } from "@/data/home-placeholders";
import { cn } from "@/lib/utils";

const QUICK_PILLARS = [
  { label: "Current Affairs", href: "/current-affairs", note: "GS-linked analysis" },
  { label: "Study Resources", href: "/study-resources", note: "Downloadable PDFs" },
  { label: "Video Lectures", href: "/videos", note: "Concept sessions" },
  { label: "UPSC & PCS Updates", href: "/updates", note: "Exam notices" },
  { label: "MCQ Practice", href: "/practice", note: "Prelims-style tests" },
];

export function HeroSection() {
  return (
    <section className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:gap-10 sm:px-6 sm:py-14 lg:grid-cols-12 lg:items-end lg:gap-12 lg:py-24">
        <div className="lg:col-span-8">
          <p className="font-serif text-lg italic text-[#595959] sm:text-2xl">
            Think. Lead. Transform.
          </p>
          <h1 className="mt-3 font-display text-3xl font-semibold leading-[1.08] tracking-tight text-kardashev-black sm:mt-4 sm:text-5xl md:text-6xl">
            Kardashev SK Academy
            <span className="mt-1.5 block text-[#595959] sm:mt-2">
              UPSC &amp; State PCS
            </span>
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-relaxed text-[#595959] sm:mt-6 sm:text-lg">
            A focused educational publication and learning platform led by
            Satender Sir — bringing together current affairs analysis, study
            resources, video lectures, examination updates, and MCQ practice in
            one place.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link
              href="/study-resources"
              className={cn(buttonVariants({ size: "lg" }), "w-full sm:w-auto")}
            >
              <span>Explore Learning Resources</span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(
                buttonVariants({ variant: "outline", size: "lg" }),
                "w-full sm:w-auto"
              )}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Watch on YouTube</span>
            </a>
          </div>
        </div>

        <aside
          aria-label="Quick navigation index"
          className="border border-kardashev-black/15 bg-kardashev-white p-4 sm:p-6 lg:col-span-4"
        >
          <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
            Study Hub Index
          </p>
          <ul className="mt-3 divide-y divide-kardashev-black/10 sm:mt-4">
            {QUICK_PILLARS.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  className={cn(
                    "group flex items-center justify-between gap-3 py-2.5 text-sm transition-colors hover:text-[#595959] sm:py-3"
                  )}
                >
                  <div className="min-w-0 flex flex-col gap-0.5 sm:block">
                    <span className="font-medium text-kardashev-black">
                      {item.label}
                    </span>
                    <span className="text-xs text-[#595959] sm:ml-2">
                      <span className="hidden sm:inline">— </span>
                      {item.note}
                    </span>
                  </div>
                  <ArrowUpRight
                    className="h-4 w-4 shrink-0 text-[#595959] transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-kardashev-black"
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </section>
  );
}
