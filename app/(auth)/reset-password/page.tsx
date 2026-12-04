"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, XCircle } from "lucide-react";
import AuthShell, { AuthError, AuthSubmit } from "@/components/auth/AuthShell";
import PasswordInput, {
  PasswordStrength,
} from "@/components/auth/PasswordInput";
import Field from "@/components/ui/Field";
import { validatePassword } from "@/lib/client-validation";

function ResetPasswordContent() {
  const router = useRouter();
  const token = useSearchParams().get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<{ password?: string; confirm?: string }>(
    {}
  );
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    const passwordError = validatePassword(password);
    const confirmError =
      password !== confirmPassword ? "Passwords do not match" : undefined;

    if (passwordError || confirmError) {
      setErrors({ password: passwordError, confirm: confirmError });
      return;
    }
    setErrors({});

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });

      const data = await res.json();

      if (!res.ok) {
        setServerError(data.error?.message ?? "Reset failed. Please try again.");
        return;
      }

      setIsSuccess(true);
      setTimeout(() => router.push("/login"), 3000);
    } catch {
      setServerError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  if (!token) {
    return (
      <AuthShell title="Invalid link">
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-danger/20 bg-danger/10">
            <XCircle className="h-8 w-8 text-danger" aria-hidden="true" />
          </div>
          <p className="text-sm text-text-secondary">
            This password reset link is invalid or has expired.
          </p>
          <Link
            href="/forgot-password"
            className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
          >
            Request New Link
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title={
        <>
          New <span className="gradient-text">password.</span>
        </>
      }
      subtitle="Choose a strong password for your account."
      footer={
        <p className="text-center text-xs text-text-tertiary">
          <Link
            href="/login"
            className="text-brand-soft underline underline-offset-2 transition-colors hover:text-white"
          >
            Back to login
          </Link>
        </p>
      }
    >
      {isSuccess ? (
        <div className="space-y-4 text-center" role="status">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/10">
            <CheckCircle2 className="h-8 w-8 text-success" aria-hidden="true" />
          </div>
          <h2 className="text-2xl font-bold text-white">
            Password <span className="gradient-text">updated</span>
          </h2>
          <p className="text-sm text-text-secondary">Redirecting to login…</p>
        </div>
      ) : (
        <div className="space-y-5">
          {serverError && <AuthError>{serverError}</AuthError>}

          <form suppressHydrationWarning onSubmit={handleSubmit} noValidate className="space-y-5">
            <div>
              <Field label="New password" error={errors.password}>
                {(props) => (
                  <PasswordInput
                    {...props}
                    autoComplete="new-password"
                    hasError={Boolean(errors.password)}
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (errors.password)
                        setErrors((p) => ({ ...p, password: undefined }));
                    }}
                    placeholder="Min. 8 characters"
                  />
                )}
              </Field>
              <PasswordStrength password={password} />
            </div>

            <Field label="Confirm password" error={errors.confirm}>
              {(props) => (
                <PasswordInput
                  {...props}
                  autoComplete="new-password"
                  hasError={Boolean(errors.confirm)}
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirm)
                      setErrors((p) => ({ ...p, confirm: undefined }));
                  }}
                  placeholder="Re-enter password"
                />
              )}
            </Field>

            <AuthSubmit isLoading={isLoading} loadingLabel="Updating…">
              Reset Password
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

export default function ResetPasswordPage() {
  return (
    <Suspense>
      <ResetPasswordContent />
    </Suspense>
  );
}
