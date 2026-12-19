import Link from "next/link";
import { ArrowRight, User } from "lucide-react";

export function EducatorIntroSection() {
  return (
    <section className="border-b border-kardashev-black/10 bg-kardashev-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-12 md:items-center md:py-24">
        <div className="md:col-span-5">
          <div className="flex aspect-[4/5] flex-col items-center justify-center border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center">
            <User
              className="h-12 w-12 text-kardashev-black/30"
              aria-hidden="true"
            />
            <p className="mt-4 font-display text-sm font-medium uppercase tracking-wider text-kardashev-black">
              Satender Sir
            </p>
            <p className="mt-1 text-xs text-[#595959]">
              Educator portrait placeholder
            </p>
          </div>
        </div>

        <div className="md:col-span-7 md:pl-6">
          <p className="font-serif text-lg italic text-[#595959]">
            The Educator &amp; Academy
          </p>
          <h2 className="mt-2 font-display text-3xl font-semibold tracking-tight text-kardashev-black sm:text-4xl">
            Built around structured, concept-first civil services preparation.
          </h2>
          <p className="mt-5 text-base leading-relaxed text-[#595959]">
            Kardashev SK Academy UPSC is built around the teaching and
            educational content of Satender Sir. Rather than scattering
            aspirants across disconnected platforms, the academy brings current
            affairs analysis, downloadable study notes, video lectures, and
            practice quizzes into a single, distraction-free space.
          </p>
          <p className="mt-4 border-l-2 border-kardashev-black/20 pl-4 text-sm leading-relaxed text-[#595959]">
            Educator biography placeholder: Verified background, teaching
            philosophy, and subject focus details will be added here directly
            from Satender Sir before public launch.
          </p>

          <div className="mt-8">
            <Link
              href="/about"
              className="group inline-flex items-center gap-2 text-sm font-medium text-kardashev-black underline-offset-4 hover:underline"
            >
              <span>Read more about the academy</span>
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
