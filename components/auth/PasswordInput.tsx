"use client";

import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { inputClasses } from "@/components/ui/Field";

type PasswordInputProps = Omit<React.ComponentProps<"input">, "type"> & {
  hasError?: boolean;
};

/**
 * Password field with a show/hide toggle.
 *
 * The toggle sits inside the input, so the input reserves right padding for it
 * and the button gets a 44px hit area that doesn't overlap the text.
 */
export default function PasswordInput({
  hasError,
  className,
  ...props
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <input
        {...props}
        type={visible ? "text" : "password"}
        className={`${inputClasses(hasError)} pr-12 ${className ?? ""}`}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        // Tab order should go field → next field, not field → eye toggle.
        tabIndex={-1}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute right-1 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-text-tertiary transition-colors hover:text-text-primary"
      >
        {visible ? (
          <EyeOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Eye className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

/** Live strength meter + rule checklist shown under a new-password field. */
export function PasswordStrength({ password }: { password: string }) {
  const checks: [boolean, string][] = [
    [password.length >= 8, "At least 8 characters"],
    [/[A-Z]/.test(password), "One uppercase letter"],
    [/[a-z]/.test(password), "One lowercase letter"],
    [/[0-9]/.test(password), "One number"],
  ];

  const met = checks.filter(([ok]) => ok).length;
  const tone =
    met <= 1
      ? "bg-danger"
      : met === 2
        ? "bg-warning"
        : met === 3
          ? "bg-info"
          : "bg-success";

  if (!password) return null;

  return (
    <div className="mt-3 space-y-2">
      <div className="flex gap-1" role="presentation">
        {[1, 2, 3, 4].map((i) => (
          <span
            key={i}
            className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
              i <= met ? tone : "bg-white/10"
            }`}
          />
        ))}
      </div>
      {/* Announced politely so a screen reader hears progress without spam. */}
      <ul
        aria-live="polite"
        className="grid grid-cols-1 gap-x-4 gap-y-1 xs:grid-cols-2 sm:grid-cols-2"
      >
        {checks.map(([ok, label]) => (
          <li
            key={label}
            className={`flex items-center gap-1.5 text-xs transition-colors ${
              ok ? "text-success" : "text-text-tertiary"
            }`}
          >
            <span aria-hidden="true">{ok ? "✓" : "○"}</span>
            {label}
            <span className="sr-only">{ok ? " — met" : " — not met"}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
