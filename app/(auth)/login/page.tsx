"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Loader2, RefreshCw } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import AuthShell, { AuthError, AuthSubmit } from "@/components/auth/AuthShell";
import PasswordInput from "@/components/auth/PasswordInput";
import Field from "@/components/ui/Field";
import {
  isValid,
  validateLogin,
  type FieldErrors,
  type LoginFields,
} from "@/lib/client-validation";

export default function LoginPage() {
  const router = useRouter();
  const { user, login } = useAuth();

  useEffect(() => {
    if (!user) return;
    router.push(user.role === "ADMIN" ? "/admin/dashboard" : "/dashboard");
  }, [user, router]);

  const [form, setForm] = useState({ email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors<LoginFields>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Unverified-email recovery (shown when login returns 403)
  const [needsVerification, setNeedsVerification] = useState(false);
  const [resendStatus, setResendStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [resendMessage, setResendMessage] = useState("");

  async function handleResend() {
    if (!form.email || resendStatus === "loading") return;

    setResendStatus("loading");
    setResendMessage("");
    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: form.email }),
      });
      const data = await res.json();

      if (!res.ok) {
        setResendStatus("error");
        setResendMessage(
          data.error?.message ?? "Failed to resend. Please try again."
        );
        return;
      }

      setResendStatus("success");
      setResendMessage("Verification email sent! Check your inbox.");
    } catch {
      setResendStatus("error");
      setResendMessage("Something went wrong. Please try again.");
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLInputElement>) {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name as LoginFields]) {
      setErrors((prev) => ({ ...prev, [name]: undefined }));
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setServerError(null);
    setNeedsVerification(false);
    setResendStatus("idle");
    setResendMessage("");

    const fieldErrors = validateLogin(form);
    setErrors(fieldErrors);
    if (!isValid(fieldErrors)) return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });

      const data = await res.json();

      if (!res.ok) {
        setServerError(data.error?.message ?? "Login failed. Please try again.");
        // 403 = email not verified — offer a resend path instead of a dead end
        if (res.status === 403) setNeedsVerification(true);
        return;
      }

      const authedUser = data.data?.user;
      if (authedUser) {
        login(authedUser);
        if (authedUser.role === "ADMIN") {
          router.push("/admin/dashboard");
          return;
        }
      }

      router.push("/dashboard");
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
          Welcome <span className="gradient-text">back.</span>
        </>
      }
      subtitle="Sign in to continue creating and earning."
      footer={
        <>
          <p className="text-center text-xs text-text-tertiary">
            Don&apos;t have an account?{" "}
            <Link
              href="/signup"
              className="text-brand-soft underline underline-offset-2 transition-colors hover:text-white"
            >
              Sign up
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

        {needsVerification && (
          <div className="space-y-3 rounded-xl border border-cosmic-blue/25 bg-cosmic-blue/5 px-4 py-3">
            <p className="text-xs leading-relaxed text-text-secondary">
              Haven&apos;t received it? We can send a new verification link to{" "}
              <span className="font-medium text-text-primary">{form.email}</span>
              .
            </p>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendStatus === "loading" || resendStatus === "success"}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-lg border border-line-strong bg-white/[0.04] text-sm font-medium text-text-secondary transition-colors hover:bg-white/[0.08] hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
            >
              {resendStatus === "loading" ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : resendStatus === "success" ? (
                <>
                  <CheckCircle2
                    className="h-4 w-4 text-success"
                    aria-hidden="true"
                  />
                  <span className="text-success">Email sent</span>
                </>
              ) : (
                <>
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Resend verification email
                </>
              )}
            </button>
            {resendMessage && (
              <p
                className={`text-xs ${
                  resendStatus === "error" ? "text-danger" : "text-success"
                }`}
              >
                {resendMessage}
              </p>
            )}
          </div>
        )}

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

          <Field
            label="Password"
            error={errors.password}
            action={
              <Link
                href="/forgot-password"
                className="text-xs text-brand-soft transition-colors hover:text-white"
              >
                Forgot password?
              </Link>
            }
          >
            {(props) => (
              <PasswordInput
                {...props}
                name="password"
                autoComplete="current-password"
                hasError={Boolean(errors.password)}
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
              />
            )}
          </Field>

          <AuthSubmit isLoading={isLoading} loadingLabel="Signing in…">
            Sign In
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
