"use client";

import { useId } from "react";
import { cn } from "@/lib/utils";

/**
 * Shared input styling. Every form in the app used to repeat this string; now
 * there's one definition, and the error state is derived rather than a second
 * near-identical string.
 */
export function inputClasses(hasError?: boolean) {
  return cn(
    "w-full rounded-xl border bg-white/[0.05] px-4 text-sm text-text-primary",
    "placeholder:text-text-tertiary outline-none transition-all",
    // 44px tall — comfortable to tap, and tall enough that iOS never zooms.
    "h-11 py-3",
    "focus:bg-white/[0.08] focus:ring-2",
    hasError
      ? "border-danger/60 focus:border-danger focus:ring-danger/20"
      : "border-line-strong focus:border-brand/60 focus:ring-brand/20",
    "disabled:cursor-not-allowed disabled:opacity-60"
  );
}

interface FieldProps {
  label: string;
  /** Rendered as a muted "(optional)" hint next to the label. */
  optional?: boolean;
  error?: string;
  /** Helper text shown under the control when there is no error. */
  hint?: string;
  /** Right-aligned slot in the label row, e.g. a "Forgot password?" link. */
  action?: React.ReactNode;
  /**
   * Render prop. The first argument is the aria/id plumbing to spread onto the
   * control; the second is the default input styling, which callers that bring
   * their own styling (textarea, PasswordInput) simply don't declare.
   */
  children: (
    controlProps: {
      id: string;
      "aria-invalid": boolean;
      "aria-describedby": string | undefined;
      suppressHydrationWarning: true;
    },
    inputClassName: string
  ) => React.ReactNode;
}

/**
 * Label + control + error message, wired up for screen readers.
 *
 * The control is a render prop so the caller keeps full control of the element
 * (input, textarea, or an input wrapped for a trailing icon) while this handles
 * the id/aria plumbing that's easy to forget.
 */
export default function Field({
  label,
  optional,
  error,
  hint,
  action,
  children,
}: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const hasMessage = Boolean(error || hint);

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className="text-sm font-medium text-text-secondary">
          {label}
          {optional && (
            <span className="ml-1 font-normal text-text-tertiary">
              (optional)
            </span>
          )}
        </label>
        {action}
      </div>

      {children(
        {
          id,
          "aria-invalid": Boolean(error),
          "aria-describedby": hasMessage ? messageId : undefined,
          // Browsers' autofill (e.g. Chrome on iOS adds __gcruniqueid) tags
          // inputs before React hydrates. Ignore attribute diffs on this
          // element only; content mismatches are still reported.
          suppressHydrationWarning: true,
        },
        inputClasses(Boolean(error))
      )}

      {hasMessage && (
        <p
          id={messageId}
          // Announce validation failures without stealing focus.
          role={error ? "alert" : undefined}
          className={cn(
            "text-xs",
            error ? "text-danger" : "text-text-tertiary"
          )}
        >
          {error ?? hint}
        </p>
      )}
    </div>
  );
}
