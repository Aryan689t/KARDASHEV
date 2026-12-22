import Link from "next/link";
import { ArrowRight, Play } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { YOUTUBE_CHANNEL_URL } from "@/data/home-placeholders";
import { cn } from "@/lib/utils";

export function HeroSection() {
  return (
    <section
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-kardashev-black/10 bg-kardashev-offwhite"
    >
      {/* Mobile-only Ashoka Lion Capital backdrop (max-width: 767px) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none md:hidden"
      >
        <div
          className="h-full w-full bg-cover bg-[position:center_-160px] bg-no-repeat"
          style={{
            backgroundImage: "url('/images/hero-ashoka-mobile.webp')",
          }}
        />
        {/* Subtle dark gradient behind lower text, description, and CTA buttons */}
        <div className="absolute inset-0 bg-gradient-to-b from-kardashev-black/15 via-kardashev-black/65 via-45% to-kardashev-black/80" />
        {/* Bottom fade into the off-white page background */}
        <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-kardashev-offwhite via-kardashev-offwhite/45 to-transparent" />
      </div>

      {/* Desktop architectural composition anchored to the right 42–45% */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden select-none lg:block lg:w-[60%] xl:w-[58%]"
        style={{
          WebkitMaskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.35) 18%, rgba(0,0,0,0.85) 36%, black 52%)",
          maskImage:
            "linear-gradient(to right, transparent 0%, rgba(0,0,0,0.35) 18%, rgba(0,0,0,0.85) 36%, black 52%)",
        }}
      >
        <div
          className="h-full w-full bg-cover bg-right-bottom bg-no-repeat"
          style={{
            backgroundImage: "url('/images/hero-architecture.webp')",
          }}
        />
        {/* Subtle top fade into navbar */}
        <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-kardashev-offwhite/60 to-transparent" />
      </div>

      {/* Main content container */}
      <div className="relative z-10 mx-auto flex min-h-[590px] max-w-6xl items-end px-4 pb-14 pt-52 sm:min-h-[620px] sm:px-6 sm:pb-16 sm:pt-56 md:min-h-0 md:items-center md:py-16 lg:min-h-[min(calc(100vh-4rem),780px)] lg:py-20">
        <div className="w-full max-w-xl lg:max-w-[640px]">
          <p className="font-serif text-lg italic text-kardashev-white/90 sm:text-2xl md:text-[#595959]">
            Think. Lead. Transform.
          </p>

          <h1
            id="hero-heading"
            className="mt-3 font-display text-[32px] font-semibold leading-[1.1] tracking-tight text-kardashev-white sm:mt-4 sm:text-5xl md:text-kardashev-black lg:whitespace-nowrap lg:text-[48px] xl:text-[54px]"
          >
            Kardashev SK Academy
            <span className="mt-1.5 block text-kardashev-white/80 sm:mt-2 md:text-[#595959]">
              UPSC &amp; State PCS
            </span>
          </h1>

          <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-kardashev-white/90 sm:mt-6 sm:text-[17px] md:text-[#595959]">
            A focused educational publication and learning platform led by
            Satender Sir — bringing together current affairs analysis, study
            resources, video lectures, examination updates, and MCQ practice in
            one place.
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link
              href="/study-resources"
              className={cn(
                buttonVariants({ size: "lg" }),
                "w-full bg-kardashev-white text-kardashev-black hover:bg-kardashev-offwhite sm:w-auto md:bg-kardashev-black md:text-kardashev-white md:hover:bg-kardashev-black/85"
              )}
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
                "w-full border-kardashev-white/50 bg-kardashev-black/45 text-kardashev-white backdrop-blur-[2px] hover:bg-kardashev-black/65 sm:w-auto md:border-kardashev-black/20 md:bg-kardashev-white/85 md:text-kardashev-black md:backdrop-blur-none md:hover:bg-kardashev-white"
              )}
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              <span>Watch on YouTube</span>
            </a>
          </div>
        </div>
      </div>

      {/* Tablet-only architectural composition stacked cleanly below hero text */}
      <div
        aria-hidden="true"
        className="relative hidden aspect-[16/9] max-h-[340px] w-full overflow-hidden md:block lg:hidden"
      >
        <div
          className="h-full w-full bg-cover bg-right-bottom bg-no-repeat"
          style={{
            backgroundImage: "url('/images/hero-architecture.webp')",
          }}
        />
        <div className="absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-kardashev-offwhite to-transparent" />
      </div>
    </section>
  );
}
