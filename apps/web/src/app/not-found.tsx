import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-4xl flex-col items-start justify-center px-4 py-20 sm:px-6">
      <p className="font-serif text-lg italic text-[#595959]">404 — Not Found</p>
      <h1 className="mt-2 font-display text-4xl font-semibold tracking-tight text-kardashev-black sm:text-5xl">
        Page not found
      </h1>
      <p className="mt-4 max-w-xl text-base leading-relaxed text-[#595959]">
        The page you requested could not be found. It may have been moved or is
        not available.
      </p>
      <div className="mt-8 flex flex-wrap gap-4">
        <Link href="/" className={buttonVariants({ size: "lg" })}>
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Return to Home</span>
        </Link>
        <Link
          href="/current-affairs"
          className={buttonVariants({ variant: "outline", size: "lg" })}
        >
          Browse Current Affairs
        </Link>
      </div>
    </section>
  );
}
