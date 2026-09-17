"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mail,
  RefreshCw,
  XCircle,
} from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";

type Status = "loading" | "success" | "error" | "pending";
type ResendStatus = "idle" | "loading" | "success" | "error";

const PRIMARY_LINK =
  "group flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white transition-colors hover:bg-brand-strong";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const email = searchParams.get("email");
  const isPending = searchParams.get("pending") === "true";

  const [status, setStatus] = useState<Status>(
    isPending ? "pending" : token ? "loading" : "error"
  );
  const [errorMessage, setErrorMessage] = useState("");

  const [resendStatus, setResendStatus] = useState<ResendStatus>("idle");
  const [resendMessage, setResendMessage] = useState("");

  useEffect(() => {
    if (!token || isPending) return;

    async function verify() {
      try {
        const res = await fetch(`/api/auth/verify-email?token=${token}`);
        const data = await res.json();

        if (!res.ok) {
          setStatus("error");
          setErrorMessage(
            data.error?.message ??
              "Verification failed. The link may be expired."
          );
          return;
        }

        setStatus("success");
      } catch {
        setStatus("error");
        setErrorMessage("Something went wrong. Please try again.");
      }
    }

    verify();
  }, [token, isPending]);

  async function handleResend() {
    if (!email || resendStatus === "loading") return;

    setResendStatus("loading");
    setResendMessage("");

    try {
      const res = await fetch("/api/auth/resend-verification", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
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

  const resendButton = (emphasis: "primary" | "secondary") => (
    <button
      type="button"
      onClick={handleResend}
      disabled={resendStatus === "loading" || resendStatus === "success"}
      className={
        emphasis === "primary"
          ? `${PRIMARY_LINK} disabled:cursor-not-allowed disabled:opacity-50`
          : "flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line-strong bg-white/[0.03] text-sm font-medium text-text-secondary transition-colors hover:bg-white/[0.06] hover:text-text-primary disabled:cursor-not-allowed disabled:opacity-50"
      }
    >
      {resendStatus === "loading" ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : resendStatus === "success" ? (
        <>
          <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
          Email sent
        </>
      ) : (
        <>
          <RefreshCw className="h-4 w-4" aria-hidden="true" />
          {emphasis === "primary"
            ? "Send a new verification link"
            : "Resend verification email"}
        </>
      )}
    </button>
  );

  const resendFeedback = resendMessage && (
    <p
      role="status"
      className={`text-center text-xs ${
        resendStatus === "error" ? "text-danger" : "text-success"
      }`}
    >
      {resendMessage}
    </p>
  );

  const titleByStatus: Record<Status, React.ReactNode> = {
    pending: "Check your email",
    loading: "Verifying…",
    success: (
      <>
        Email <span className="gradient-text">verified.</span>
      </>
    ),
    error: "Verification failed",
  };

  return (
    <AuthShell title={titleByStatus[status]}>
      {status === "pending" && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-cosmic-blue/20 bg-cosmic-blue/10">
            <Mail className="h-8 w-8 text-cosmic-blue" aria-hidden="true" />
          </div>
          <p className="text-sm leading-relaxed text-text-secondary">
            We&apos;ve sent a verification link to{" "}
            <span className="font-medium text-text-primary">
              {email || "your email"}
            </span>
            . Click the link to verify your email and activate your account.
          </p>
          <div className="space-y-3 pt-2">
            <Link href="/login" className={PRIMARY_LINK}>
              Go to Login
              <ArrowRight
                className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
            {email && resendButton("secondary")}
            {resendFeedback}
          </div>
          <p className="pt-1 text-xs text-text-tertiary">
            Didn&apos;t get the email? Check your spam folder or resend above.
          </p>
        </div>
      )}

      {status === "loading" && (
        <div className="space-y-4 text-center" role="status">
          <Loader2
            className="mx-auto h-12 w-12 animate-spin text-brand"
            aria-hidden="true"
          />
          <p className="text-sm text-text-secondary">
            Please wait while we verify your email address.
          </p>
        </div>
      )}

      {status === "success" && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-emerald-500/20 bg-emerald-500/10">
            <CheckCircle2 className="h-8 w-8 text-success" aria-hidden="true" />
          </div>
          <p className="text-sm text-text-secondary">
            Your email has been verified. You can now log in to your account.
          </p>
          <Link href="/login" className={`${PRIMARY_LINK} mt-2`}>
            Go to Login
            <ArrowRight
              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Link>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-danger/20 bg-danger/10">
            <XCircle className="h-8 w-8 text-danger" aria-hidden="true" />
          </div>
          <p className="text-sm text-text-secondary">
            {errorMessage || "The verification link is invalid or has expired."}
          </p>
          <div className="space-y-3 pt-2">
            {email ? (
              resendButton("primary")
            ) : (
              <Link href="/signup" className={PRIMARY_LINK}>
                Try Again
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
            )}
            {resendFeedback}
            <Link
              href="/login"
              className="block text-sm text-text-tertiary transition-colors hover:text-text-secondary"
            >
              Back to login
            </Link>
          </div>
        </div>
      )}
    </AuthShell>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense>
      <VerifyEmailContent />
    </Suspense>
  );
}
