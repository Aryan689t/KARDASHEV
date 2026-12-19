import type { Metadata } from "next";
import { ArrowUpRight, Play } from "lucide-react";
import { ContactForm } from "@/components/contact/contact-form";
import { Breadcrumbs } from "@/components/layout/breadcrumbs";
import { buttonVariants } from "@/components/ui/button";
import { YOUTUBE_CHANNEL_URL } from "@/data/home-placeholders";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Reach out to Kardashev SK Academy for UPSC and State PCS enquiries or visit the official YouTube channel.",
};

export default function ContactPage() {
  return (
    <section className="bg-kardashev-offwhite">
      <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6 md:py-20">
        <Breadcrumbs
          items={[{ label: "Home", href: "/" }, { label: "Contact" }]}
        />

        <div className="mt-8 max-w-3xl">
          <p className="font-serif text-lg italic text-[#595959]">
            Academy Enquiries
          </p>
          <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
            Contact Us
          </h1>
          <p className="mt-4 text-base leading-relaxed text-[#595959] sm:text-lg">
            Have a question about study resources, current affairs coverage, or
            upcoming lectures at Kardashev SK Academy? Use the enquiry form or
            connect via our verified YouTube channel.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-7">
            <ContactForm />
          </div>

          <aside
            aria-label="Academy channels and contact status"
            className="space-y-6 lg:col-span-5"
          >
            <div className="border border-kardashev-black/15 bg-kardashev-white p-6 sm:p-8">
              <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
                Official Digital Channel
              </p>
              <h2 className="mt-2 font-display text-xl font-semibold text-kardashev-black">
                Kardashev SK Academy UPSC on YouTube
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-[#595959]">
                Follow video lectures, current affairs discussions, and channel
                updates directly on our verified YouTube channel (
                <span className="font-medium text-kardashev-black">
                  @SATENDERGEOTECHUPSC
                </span>
                ).
              </p>
              <div className="mt-6">
                <a
                  href={YOUTUBE_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ size: "lg" })}
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  <span>Visit YouTube Channel</span>
                  <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div className="border border-kardashev-black/15 bg-kardashev-white p-6 sm:p-8">
              <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
                Additional Contact Details (Pending)
              </p>
              <p className="mt-3 text-sm leading-relaxed text-[#595959]">
                Official academy email address, WhatsApp contact, and any
                additional social profiles will be published here once confirmed
                by the academy. Backend enquiry delivery will be enabled in
                Phase 4.
              </p>
            </div>
          </aside>
        </div>
      </div>
    </section>
  );
}
