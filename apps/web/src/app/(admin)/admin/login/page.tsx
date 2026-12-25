import type { Metadata } from "next";
import Link from "next/link";
import { AdminLoginForm } from "@/components/admin/admin-login-form";
import { BackendWakeupCard } from "@/components/admin/backend-wakeup-card";

export const metadata: Metadata = {
  title: "Admin Sign In",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AdminLoginPage() {
  return (
    <div className="mx-auto max-w-md py-12">
      <div className="border border-kardashev-black/15 bg-kardashev-offwhite p-6 sm:p-8">
        <p className="text-xs font-medium uppercase tracking-widest text-[#595959]">
          Restricted Access
        </p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight text-kardashev-black">
          Administrator Sign In
        </h1>
        <p className="mt-2 text-sm text-[#595959]">
          Sign in with your authorized Kardashev SK Academy administrator
          credentials.
        </p>

        <AdminLoginForm />
      </div>

      <BackendWakeupCard />

      <p className="mt-6 text-center text-xs text-[#595959]">
        <Link href="/" className="underline-offset-4 hover:underline">
          Return to public website
        </Link>
      </p>
    </div>
  );
}
