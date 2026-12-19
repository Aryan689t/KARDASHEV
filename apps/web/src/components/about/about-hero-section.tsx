import { Breadcrumbs } from "@/components/layout/breadcrumbs";

const TARGET_EXAMS = [
  "UPSC Civil Services Examination (Prelims & Mains)",
  "State Public Service Commission (PCS) Examinations",
  "General Studies & Current Affairs Integration",
];

export function AboutHeroSection() {
  return (
    <section className="border-b border-kardashev-black/10 bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs items={[{ label: "Home", href: "/" }, { label: "About" }]} />

        <div className="mt-8 grid gap-10 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-8">
            <p className="font-serif text-xl italic text-[#595959]">
              Think. Lead. Transform.
            </p>
            <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
              About Kardashev SK Academy
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-[#595959] sm:text-lg">
              Kardashev SK Academy is a digital educational platform for UPSC
              Civil Services and State PCS aspirants, built around the teaching
              and content of Satender Sir. It brings current affairs analysis,
              study materials, recorded lectures, exam updates, and practice
              quizzes into one centralized publication.
            </p>
          </div>

          <aside
            aria-label="Examination focus"
            className="border border-kardashev-black/15 bg-kardashev-white p-6 lg:col-span-4"
          >
            <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
              Target Examinations
            </p>
            <ul className="mt-4 space-y-2.5 text-sm text-kardashev-black">
              {TARGET_EXAMS.map((exam) => (
                <li key={exam} className="border-l-2 border-kardashev-black pl-3">
                  {exam}
                </li>
              ))}
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
