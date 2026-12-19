import { User } from "lucide-react";
import { SectionHeading } from "@/components/layout/section-heading";

const PENDING_EDUCATOR_FIELDS = [
  {
    label: "Educational Qualifications",
    placeholder:
      "Placeholder: Verified academic degrees and credentials to be supplied by Satender Sir.",
  },
  {
    label: "Teaching Experience",
    placeholder:
      "Placeholder: Verified years of teaching and mentorship experience to be supplied by Satender Sir.",
  },
  {
    label: "Subjects Taught",
    placeholder:
      "Placeholder: Verified list of UPSC & State PCS subjects taught to be confirmed by Satender Sir.",
  },
  {
    label: "Teaching Philosophy & Approach",
    placeholder:
      "Placeholder: Educator-approved statement on pedagogy, conceptual clarity, and answer-writing approach.",
  },
];

export function EducatorProfileSection() {
  return (
    <section className="border-b border-kardashev-black/10 bg-kardashev-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <SectionHeading
          eyebrow="Educator Profile"
          title="About Satender Sir"
          description="Biographical and professional details are published only after direct verification by the educator."
        />

        <div className="mt-10 grid gap-10 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-4">
            <div className="flex aspect-[4/5] flex-col items-center justify-center border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center">
              <User
                className="h-14 w-14 text-kardashev-black/30"
                aria-hidden="true"
              />
              <p className="mt-4 font-display text-sm font-semibold uppercase tracking-wider text-kardashev-black">
                Satender Sir
              </p>
              <p className="mt-1 text-xs text-[#595959]">
                Verified photograph pending
              </p>
            </div>
          </div>

          <div className="space-y-8 lg:col-span-8">
            <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-6">
              <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
                Educator-Approved Biography (Pending)
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#595959] sm:text-base">
                Satender Sir is the educator and content administrator behind
                Kardashev SK Academy UPSC and its YouTube channel
                (@SATENDERGEOTECHUPSC). A complete, educator-approved biography
                will be published here once finalized.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {PENDING_EDUCATOR_FIELDS.map((field) => (
                <div
                  key={field.label}
                  className="border border-kardashev-black/10 bg-kardashev-white p-5"
                >
                  <p className="font-display text-sm font-semibold text-kardashev-black">
                    {field.label}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-[#595959]">
                    {field.placeholder}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
