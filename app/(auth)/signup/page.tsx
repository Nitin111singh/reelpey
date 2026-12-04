"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import AuthShell, { AuthError, AuthSubmit } from "@/components/auth/AuthShell";
import PasswordInput, {
  PasswordStrength,
} from "@/components/auth/PasswordInput";
import Field from "@/components/ui/Field";
import {
  isValid,
  validateSignup,
  type FieldErrors,
  type SignupFields,
} from "@/lib/client-validation";

export default function SignupPage() {
  const router = useRouter();

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors<SignupFields>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name as SignupFields]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);

    const fieldErrors = validateSignup(form);
    setErrors(fieldErrors);
    if (!isValid(fieldErrors)) return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setServerError(
          data.error?.message ?? "Registration failed. Please try again."
        );
        return;
      }

      router.push(
        `/verify-email?email=${encodeURIComponent(form.email)}&pending=true`
      );
    } catch {
      setServerError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <AuthShell
      title={
        <>
          Create your <span className="gradient-text">account.</span>
        </>
      }
      subtitle="Join 60K+ creators earning from their content."
      footer={
        <>
          <p className="text-center text-xs text-text-tertiary">
            Already have an account?{" "}
            <Link
              href="/login"
              className="text-brand-soft underline underline-offset-2 transition-colors hover:text-white"
            >
              Sign in
            </Link>
          </p>
          <p className="mt-3 text-center text-xs text-text-tertiary">
            By continuing, you agree to our{" "}
            <Link href="/terms" className="underline hover:text-text-secondary">
              Terms of Service
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy"
              className="underline hover:text-text-secondary"
            >
              Privacy Policy
            </Link>
          </p>
        </>
      }
    >
      <div className="space-y-5">
        {serverError && <AuthError>{serverError}</AuthError>}

        <form suppressHydrationWarning onSubmit={handleSubmit} noValidate className="space-y-5">
          <Field label="Email address" error={errors.email}>
            {(props, inputClassName) => (
              <input
                className={inputClassName}
                {...props}
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
              />
            )}
          </Field>

          <div>
            <Field label="Password" error={errors.password}>
              {(props) => (
                <PasswordInput
                  {...props}
                  name="password"
                  autoComplete="new-password"
                  hasError={Boolean(errors.password)}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Min. 8 characters"
                />
              )}
            </Field>
            <PasswordStrength password={form.password} />
          </div>

          <AuthSubmit isLoading={isLoading} loadingLabel="Creating account…">
            Create Account
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </AuthSubmit>
        </form>
      </div>
    </AuthShell>
  );
}
