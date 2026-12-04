"use client";

import { useState } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import Field from "@/components/ui/Field";
import {
  isValid,
  validateCampaignRequest,
  type CampaignRequestFields,
  type FieldErrors,
} from "@/lib/client-validation";

const INITIAL_FORM = {
  fullName: "",
  email: "",
  phoneNumber: "",
  title: "",
  campaignGoals: "",
};

export default function CampaignRequestForm() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState<FieldErrors<CampaignRequestFields>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [serverError, setServerError] = useState("");

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));

    // Clear the field's error as soon as the user starts fixing it.
    if (errors[name as CampaignRequestFields]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[name as CampaignRequestFields];
        return next;
      });
    }
    if (serverError) setServerError("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError("");

    // Client-side check for fast feedback. The API re-validates with zod —
    // that's the authoritative check. See lib/client-validation.ts.
    const fieldErrors = validateCampaignRequest(form);
    setErrors(fieldErrors);
    if (!isValid(fieldErrors)) return;

    setIsSubmitting(true);
    try {
      const res = await fetch("/api/campaign-requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setServerError(
          data.error?.message || "Something went wrong. Please try again."
        );
        return;
      }

      setIsSuccess(true);
      setForm(INITIAL_FORM);
    } catch {
      setServerError("Network error. Please check your connection.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isSuccess) {
    return (
      <div className="flex flex-col items-center justify-center py-14 text-center animate-fade-in-up">
        <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/30 bg-emerald-500/15">
          <CheckCircle2 className="h-8 w-8 text-success" aria-hidden="true" />
        </div>
        <h3 className="mb-2 text-xl font-bold text-white">
          Request submitted
        </h3>
        <p className="mb-6 max-w-xs text-sm text-text-secondary">
          Our team will review your campaign request and get back to you within
          24 hours.
        </p>
        <button
          type="button"
          onClick={() => setIsSuccess(false)}
          className="h-11 rounded-xl border border-line-strong bg-white/5 px-6 text-sm font-medium text-text-secondary transition-colors hover:bg-white/10 hover:text-text-primary"
        >
          Submit another request
        </button>
      </div>
    );
  }

  return (
    <form suppressHydrationWarning onSubmit={handleSubmit} className="space-y-4" noValidate>
      <Field label="Full name" error={errors.fullName}>
        {(props, inputClassName) => (
          <input
            className={inputClassName}
            {...props}
            type="text"
            name="fullName"
            autoComplete="name"
            required
            value={form.fullName}
            onChange={handleChange}
            placeholder="Your full name"
          />
        )}
      </Field>

      <Field label="Email" error={errors.email}>
        {(props, inputClassName) => (
          <input
            className={inputClassName}
            {...props}
            type="email"
            name="email"
            autoComplete="email"
            inputMode="email"
            required
            value={form.email}
            onChange={handleChange}
            placeholder="you@company.com"
          />
        )}
      </Field>

      <Field label="Phone number" optional error={errors.phoneNumber}>
        {(props, inputClassName) => (
          <input
            className={inputClassName}
            {...props}
            type="tel"
            name="phoneNumber"
            autoComplete="tel"
            inputMode="tel"
            value={form.phoneNumber}
            onChange={handleChange}
            placeholder="+91 1234567890"
          />
        )}
      </Field>

      <Field label="Campaign title" error={errors.title}>
        {(props, inputClassName) => (
          <input
            className={inputClassName}
            {...props}
            type="text"
            name="title"
            required
            value={form.title}
            onChange={handleChange}
            placeholder="Your campaign name"
          />
        )}
      </Field>

      <Field
        label="Campaign goals & details"
        error={errors.campaignGoals}
        hint="Target audience, budget range, or any specific requirements."
      >
        {(props, inputClassName) => (
          <textarea
            {...props}
            // The shared fixed height doesn't apply to a multi-line control.
            className={`${inputClassName} h-auto min-h-24 resize-y py-3`}
            name="campaignGoals"
            rows={3}
            required
            value={form.campaignGoals}
            onChange={handleChange}
            placeholder="Tell us what you want this campaign to achieve"
          />
        )}
      </Field>

      {serverError && (
        <p
          role="alert"
          className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
        >
          {serverError}
        </p>
      )}

      <button
        type="submit"
        disabled={isSubmitting}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-bold text-white transition-colors hover:bg-brand-strong active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSubmitting ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Submitting…
          </>
        ) : (
          "Request a campaign"
        )}
      </button>

      <p className="text-center text-xs text-text-tertiary">
        We usually reply within one business day.
      </p>
    </form>
  );
}
