import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface SectionHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  actionHref?: string;
  dark?: boolean;
  className?: string;
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  actionLabel,
  actionHref,
  dark = false,
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn(
        "flex flex-col justify-between gap-6 border-b pb-8 sm:flex-row sm:items-end",
        dark ? "border-kardashev-white/15" : "border-kardashev-black/10",
        className
      )}
    >
      <div className="max-w-2xl">
        {eyebrow && (
          <p
            className={cn(
              "font-serif text-base italic",
              dark ? "text-kardashev-white/70" : "text-[#595959]"
            )}
          >
            {eyebrow}
          </p>
        )}
        <h2
          className={cn(
            "mt-2 font-display text-3xl font-semibold tracking-tight sm:text-4xl",
            dark ? "text-kardashev-white" : "text-kardashev-black"
          )}
        >
          {title}
        </h2>
        {description && (
          <p
            className={cn(
              "mt-3 text-sm leading-relaxed sm:text-base",
              dark ? "text-kardashev-white/75" : "text-[#595959]"
            )}
          >
            {description}
          </p>
        )}
      </div>

      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className={cn(
            "group inline-flex shrink-0 items-center gap-1.5 text-sm font-medium transition-colors",
            dark
              ? "text-kardashev-white hover:text-kardashev-white/75"
              : "text-kardashev-black hover:text-kardashev-grey"
          )}
        >
          <span>{actionLabel}</span>
          <ArrowUpRight
            className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
            aria-hidden="true"
          />
        </Link>
      )}
    </div>
  );
}
