import { UpdateCard } from "@/components/cards/update-card";
import { SectionHeading } from "@/components/layout/section-heading";
import { PLACEHOLDER_UPDATES } from "@/data/home-placeholders";

export function UpdatesSection() {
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

        <div className="mt-10 flex flex-col gap-4">
          {PLACEHOLDER_UPDATES.map((update) => (
            <UpdateCard key={update.slug} update={update} />
          ))}
        </div>
      </div>
    </section>
  );
}
