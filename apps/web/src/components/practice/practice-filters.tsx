import Link from "next/link";
import { PRACTICE_SUBJECTS } from "@/data/practice-placeholders";
import { cn } from "@/lib/utils";

interface PracticeFiltersProps {
  activeSubject?: string;
}

export function PracticeFilters({ activeSubject }: PracticeFiltersProps) {
  return (
    <nav
      aria-label="Practice subject filters"
      className="flex flex-wrap gap-2 border-b border-kardashev-black/10 pb-8"
    >
      <Link
        href="/practice"
        aria-current={!activeSubject ? "true" : undefined}
        className={cn(
          "border px-3 py-1.5 text-xs font-medium transition-colors",
          !activeSubject
            ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
            : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
        )}
      >
        All Subjects
      </Link>
      {PRACTICE_SUBJECTS.map((subject) => {
        const isActive = activeSubject === subject;
        return (
          <Link
            key={subject}
            href={`/practice?subject=${encodeURIComponent(subject)}`}
            aria-current={isActive ? "true" : undefined}
            className={cn(
              "border px-3 py-1.5 text-xs font-medium transition-colors",
              isActive
                ? "border-kardashev-black bg-kardashev-black text-kardashev-white"
                : "border-kardashev-black/15 bg-kardashev-white text-[#595959] hover:border-kardashev-black/40 hover:text-kardashev-black"
            )}
          >
            {subject}
          </Link>
        );
      })}
    </nav>
  );
}
