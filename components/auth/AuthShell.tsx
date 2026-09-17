import Image from "next/image";
import Link from "next/link";

interface AuthShellProps {
  /** Page heading. Wrap the emphasised part in <span className="gradient-text">. */
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  /** Rendered under the card — sign-in/sign-up switch, back links, legal copy. */
  footer?: React.ReactNode;
  /** Optional slot between the heading and the card (e.g. a step indicator). */
  aside?: React.ReactNode;
}

/**
 * Shared frame for every page under (auth).
 *
 * All five auth screens used to repeat this chrome — orbs, grid, logo lockup,
 * heading, glass card — with small drifts between them. One definition means
 * they now stay visually identical, and the decoration is server-rendered.
 */
export default function AuthShell({
  title,
  subtitle,
  children,
  footer,
  aside,
}: AuthShellProps) {
  return (
    // 100svh, not 100vh: on iOS Safari 100vh is taller than the visible area,
    // which pushes the card under the browser's bottom bar.
    <main className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-background py-10">
      <div className="aurora" aria-hidden="true">
        <span className="aurora-orb aurora-orb-1" />
        <span className="aurora-orb aurora-orb-2" />
      </div>
      <div className="grid-overlay" aria-hidden="true" />

      <div className="relative z-10 w-full max-w-md px-4 sm:px-6">
        <div className="mb-8 flex flex-col items-center">
          <Link
            href="/"
            className="mb-6 flex items-center gap-2"
            aria-label="Reelpey home"
          >
            <Image
              src="/logo.png"
              alt=""
              width={36}
              height={36}
              priority
              className="h-9 w-9 rounded-xl object-cover ring-1 ring-white/10"
            />
            <span className="text-xl font-bold tracking-tight text-white">
              Reelpey
            </span>
          </Link>

          <h1 className="text-center text-3xl font-bold tracking-tight text-white sm:text-4xl">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-3 text-center text-sm text-text-secondary">
              {subtitle}
            </p>
          )}
        </div>

        {aside}

        <div className="glass rounded-2xl p-6 sm:p-8">{children}</div>

        {footer && <div className="mt-6">{footer}</div>}
      </div>
    </main>
  );
}

/** Consistent error banner for auth forms. */
export function AuthError({ children }: { children: React.ReactNode }) {
  return (
    <p
      role="alert"
      className="rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm text-danger"
    >
      {children}
    </p>
  );
}

/** Primary submit button shared by the auth forms. */
export function AuthSubmit({
  isLoading,
  children,
  loadingLabel = "Please wait…",
}: {
  isLoading: boolean;
  children: React.ReactNode;
  loadingLabel?: string;
}) {
  return (
    <button
      type="submit"
      disabled={isLoading}
      className="group mt-2 flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand text-sm font-semibold text-white transition-colors hover:bg-brand-strong active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
    >
      {isLoading ? (
        <>
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white"
            aria-hidden="true"
          />
          <span className="sr-only">{loadingLabel}</span>
          {loadingLabel}
        </>
      ) : (
        children
      )}
    </button>
  );
}
