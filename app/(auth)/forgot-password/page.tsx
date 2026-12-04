"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import AuthShell, { AuthError, AuthSubmit } from "@/components/auth/AuthShell";
import Field from "@/components/ui/Field";
import { validateEmailOnly } from "@/lib/client-validation";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    const emailError = validateEmailOnly(email);
    setError(emailError ?? null);
    if (emailError) return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });

      const data = await res.json();

      if (!res.ok) {
        setServerError(
          data.error?.message ?? "Failed to send reset email. Please try again."
        );
        return;
      }

      setIsSubmitted(true);
    } catch {
      setServerError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthShell
      title={
        isSubmitted ? (
          <>
            Check your <span className="gradient-text">inbox.</span>
          </>
        ) : (
          <>
            Reset your <span className="gradient-text">password.</span>
          </>
        )
      }
      subtitle={
        isSubmitted
          ? undefined
          : "Enter your email and we'll send you a reset link."
      }
      footer={
        <Link
          href="/login"
          className="flex items-center justify-center gap-1.5 text-xs text-brand-soft transition-colors hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
          Back to login
        </Link>
      }
    >
      {isSubmitted ? (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/10">
            <CheckCircle2 className="h-8 w-8 text-success" aria-hidden="true" />
          </div>
          <p className="text-sm leading-relaxed text-text-secondary">
            If an account exists with{" "}
            <span className="font-medium text-text-primary">{email}</span>,
            you&apos;ll receive a reset link shortly.
          </p>
          <p className="text-xs text-text-tertiary">
            Check your spam folder if you don&apos;t see it.
          </p>
        </div>
      ) : (
        <div className="space-y-5">
          {serverError && <AuthError>{serverError}</AuthError>}

          <form suppressHydrationWarning onSubmit={handleSubmit} noValidate className="space-y-5">
            <Field label="Email address" error={error ?? undefined}>
              {(props, inputClassName) => (
                <input
                  className={inputClassName}
                  {...props}
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (error) setError(null);
                  }}
                  placeholder="you@example.com"
                />
              )}
            </Field>

            <AuthSubmit isLoading={isLoading} loadingLabel="Sending…">
              Send Reset Link
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </AuthSubmit>
          </form>
        </div>
      )}
    </AuthShell>
  );
}
