import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

/**
 * The product's button styles.
 *
 * Exported as a class generator as well as a component, because plenty of our
 * "buttons" are actually `<Link>` or `<a>` elements — those call
 * `buttonClasses()` rather than wrapping in a Slot, which keeps radix off the
 * client bundle.
 */
export const buttonClasses = cva(
  [
    "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap",
    "rounded-xl font-semibold transition-all duration-150 select-none",
    "outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-soft",
    "disabled:pointer-events-none disabled:opacity-50",
    // Press feedback that reads on touch without a hover state.
    "active:scale-[0.98] touch-manipulation",
    "[&_svg]:pointer-events-none [&_svg]:shrink-0",
  ].join(" "),
  {
    variants: {
      variant: {
        /** Primary action. One per view. */
        primary:
          "bg-brand text-white hover:bg-brand-strong",
        /** Secondary action sitting next to a primary one. */
        secondary:
          "border border-line-strong bg-white/[0.04] text-text-primary hover:border-brand/50 hover:bg-white/[0.08]",
        /** Low-emphasis action inside dense UI. */
        ghost:
          "text-text-secondary hover:bg-white/5 hover:text-text-primary",
        /** Destructive confirmation. */
        danger:
          "bg-danger/90 text-white shadow-[0_8px_24px_-10px_rgba(248,113,113,0.6)] hover:bg-danger",
        /** Inline text action. */
        link: "text-brand-soft underline-offset-4 hover:underline",
      },
      size: {
        sm: "h-9 px-3.5 text-xs",
        // 44px — the minimum comfortable touch target on mobile.
        md: "h-11 px-5 text-sm",
        lg: "h-12 px-7 text-base",
        icon: "h-10 w-10 p-0",
      },
      full: {
        true: "w-full",
        false: "",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
      full: false,
    },
  }
);

export type ButtonProps = React.ComponentProps<"button"> &
  VariantProps<typeof buttonClasses>;

export function Button({
  className,
  variant,
  size,
  full,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonClasses({ variant, size, full }), className)}
      {...props}
    />
  );
}

export default Button;
