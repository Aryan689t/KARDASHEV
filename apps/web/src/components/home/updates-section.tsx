import { UpdateCard } from "@/components/cards/update-card";
import { SectionHeading } from "@/components/layout/section-heading";
import type { ExamUpdatePreview } from "@/types/content";

interface UpdatesSectionProps {
  items: ExamUpdatePreview[];
  unavailable: boolean;
}

export function UpdatesSection({ items, unavailable }: UpdatesSectionProps) {
  return (
    <section className="border-b border-kardashev-black/10 bg-kardashev-white">
      <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 md:py-24">
        <SectionHeading
          eyebrow="Announcements & Schedules"
          title="UPSC & PCS Updates"
          description="Important examination notifications, schedules, and official links in one scannable feed."
          actionLabel="View all updates"
          actionHref="/updates"
        />

        {unavailable ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center text-sm text-[#595959]">
            Exam updates are temporarily unavailable. Please visit the Updates
            page to retry.
          </div>
        ) : items.length === 0 ? (
          <div className="mt-10 border border-kardashev-black/15 bg-kardashev-offwhite p-8 text-center text-sm text-[#595959]">
            No published examination updates yet.
          </div>
        ) : (
          <div className="mt-10 flex flex-col gap-4">
            {items.map((update) => (
              <UpdateCard key={update.slug} update={update} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
