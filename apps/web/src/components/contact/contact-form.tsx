"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { submitPublicEnquiry } from "@/services/enquiries.service";

interface FormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
  website: string;
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

const INITIAL_VALUES: FormValues = {
  name: "",
  email: "",
  subject: "",
  message: "",
  website: "",
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateForm(values: FormValues): FormErrors {
  const errors: FormErrors = {};

  if (values.name.trim().length < 2) {
    errors.name = "Please enter your full name (at least 2 characters).";
  }

  if (!values.email.trim()) {
    errors.email = "Please enter your email address.";
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = "Please enter a valid email address.";
  }

  if (values.subject.trim().length < 3) {
    errors.subject = "Please enter a subject (at least 3 characters).";
  }

  if (values.message.trim().length < 10) {
    errors.message = "Please enter a message (at least 10 characters).";
  }

  return errors;
}

export function ContactForm() {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const successRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (submitted && successRef.current) {
      successRef.current.focus();
      successRef.current.scrollIntoView({
        behavior: "smooth",
        block: "nearest",
      });
    }
  }, [submitted]);

  function handleChange(field: keyof FormValues, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
    if (submitted) {
      setSubmitted(false);
    }
    if (submitError) {
      setSubmitError(null);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) {
      return;
    }
    setSubmitError(null);

    const nextErrors = validateForm(values);
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      setSubmitted(false);
      return;
    }

    setErrors({});
    setSubmitting(true);
    try {
      await submitPublicEnquiry({
        name: values.name.trim(),
        email: values.email.trim(),
        subject: values.subject.trim(),
        message: values.message.trim(),
        ...(values.website ? { website: values.website } : {}),
      });
      setValues(INITIAL_VALUES);
      setSubmitted(true);
    } catch (err) {
      setSubmitError(
        err instanceof Error
          ? err.message
          : "Unable to submit your enquiry right now. Please try again."
      );
      setSubmitted(false);
    } finally {
      setSubmitting(false);
    }
  }

  function handleReset() {
    setValues(INITIAL_VALUES);
    setErrors({});
    setSubmitError(null);
    setSubmitted(false);
  }

  return (
    <div className="border border-kardashev-black/15 bg-kardashev-white p-6 sm:p-8">
      <h2 className="font-display text-2xl font-semibold tracking-tight text-kardashev-black">
        Send an Enquiry
      </h2>
      <p className="mt-2 text-sm text-[#595959]">
        Have a question for Kardashev SK Academy? Submit your enquiry below and
        our team will review it.
      </p>

      {submitError && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-2.5 border border-red-700 bg-red-50 p-4 text-sm text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{submitError}</span>
        </div>
      )}

      {submitted && (
        <div
          ref={successRef}
          role="status"
          aria-live="polite"
          tabIndex={-1}
          className="mt-6 border border-emerald-700 bg-emerald-50 p-4 text-sm text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-700 focus:ring-offset-2"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2
              className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-emerald-950">
                Your message has been sent successfully. We&apos;ll get back to
                you soon.
              </p>
            </div>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-5">
        <div>
          <label
            htmlFor="contact-name"
            className="block text-sm font-medium text-kardashev-black"
          >
            Name <span aria-hidden="true">*</span>
          </label>
          <input
            id="contact-name"
            name="name"
            type="text"
            autoComplete="name"
            required
            value={values.name}
            onChange={(e) => handleChange("name", e.target.value)}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name ? "contact-name-error" : undefined}
            placeholder="Your full name"
            className={cn(
              "mt-1.5 h-11 w-full border bg-kardashev-white px-3.5 text-sm text-kardashev-black placeholder:text-[#595959] focus:border-kardashev-black focus:outline-none",
              errors.name
                ? "border-red-700"
                : "border-kardashev-black/20"
            )}
          />
          {errors.name && (
            <p
              id="contact-name-error"
              role="alert"
              className="mt-1.5 inline-flex items-center gap-1 text-xs text-red-700"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.name}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-email"
            className="block text-sm font-medium text-kardashev-black"
          >
            Email <span aria-hidden="true">*</span>
          </label>
          <input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={values.email}
            onChange={(e) => handleChange("email", e.target.value)}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "contact-email-error" : undefined}
            placeholder="you@example.com"
            className={cn(
              "mt-1.5 h-11 w-full border bg-kardashev-white px-3.5 text-sm text-kardashev-black placeholder:text-[#595959] focus:border-kardashev-black focus:outline-none",
              errors.email
                ? "border-red-700"
                : "border-kardashev-black/20"
            )}
          />
          {errors.email && (
            <p
              id="contact-email-error"
              role="alert"
              className="mt-1.5 inline-flex items-center gap-1 text-xs text-red-700"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.email}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-subject"
            className="block text-sm font-medium text-kardashev-black"
          >
            Subject <span aria-hidden="true">*</span>
          </label>
          <input
            id="contact-subject"
            name="subject"
            type="text"
            required
            value={values.subject}
            onChange={(e) => handleChange("subject", e.target.value)}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={
              errors.subject ? "contact-subject-error" : undefined
            }
            placeholder="Topic of your enquiry"
            className={cn(
              "mt-1.5 h-11 w-full border bg-kardashev-white px-3.5 text-sm text-kardashev-black placeholder:text-[#595959] focus:border-kardashev-black focus:outline-none",
              errors.subject
                ? "border-red-700"
                : "border-kardashev-black/20"
            )}
          />
          {errors.subject && (
            <p
              id="contact-subject-error"
              role="alert"
              className="mt-1.5 inline-flex items-center gap-1 text-xs text-red-700"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.subject}</span>
            </p>
          )}
        </div>

        <div>
          <label
            htmlFor="contact-message"
            className="block text-sm font-medium text-kardashev-black"
          >
            Message <span aria-hidden="true">*</span>
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            required
            value={values.message}
            onChange={(e) => handleChange("message", e.target.value)}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={
              errors.message ? "contact-message-error" : undefined
            }
            placeholder="Write your question or message..."
            className={cn(
              "mt-1.5 w-full border bg-kardashev-white p-3.5 text-sm text-kardashev-black placeholder:text-[#595959] focus:border-kardashev-black focus:outline-none",
              errors.message
                ? "border-red-700"
                : "border-kardashev-black/20"
            )}
          />
          {errors.message && (
            <p
              id="contact-message-error"
              role="alert"
              className="mt-1.5 inline-flex items-center gap-1 text-xs text-red-700"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{errors.message}</span>
            </p>
          )}
        </div>

        <div className="sr-only" aria-hidden="true">
          <label htmlFor="contact-website">Website</label>
          <input
            id="contact-website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={(e) => handleChange("website", e.target.value)}
          />
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button type="submit" size="lg" disabled={submitting}>
            {submitting ? "Sending..." : "Send Enquiry"}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="lg"
            disabled={submitting}
            onClick={handleReset}
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset</span>
          </Button>
        </div>
      </form>
    </div>
  );
}
