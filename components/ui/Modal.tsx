"use client";

import { useCallback, useEffect, useId, useRef } from "react";
import { X } from "lucide-react";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  /** Optional line under the title (e.g. the account being verified). */
  subtitle?: React.ReactNode;
  /** Icon shown left of the title. */
  icon?: React.ReactNode;
  children: React.ReactNode;
  /** Sticky action row pinned to the bottom of the dialog. */
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg";
  /**
   * Bottom sheet on phones, centred dialog from `sm` up. Defaults to true —
   * a sheet is far easier to reach one-handed than a centred box.
   */
  sheetOnMobile?: boolean;
}

const SIZES = {
  sm: "sm:max-w-md",
  md: "sm:max-w-lg",
  lg: "sm:max-w-2xl",
} as const;

/** Elements that can hold focus, for the focus trap. */
const FOCUSABLE =
  'a[href],button:not([disabled]),textarea:not([disabled]),input:not([disabled]),select:not([disabled]),[tabindex]:not([tabindex="-1"])';

/**
 * The one dialog primitive for the whole product.
 *
 * Handles what every hand-rolled modal in this codebase used to miss:
 * Escape to close, click-outside to close, a focus trap, focus restoration,
 * background scroll lock, and the aria wiring screen readers need.
 */
export default function Modal({
  open,
  onClose,
  title,
  subtitle,
  icon,
  children,
  footer,
  size = "md",
  sheetOnMobile = true,
}: ModalProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const titleId = useId();

  // Keep the latest onClose without re-running the open/close effect on every
  // render. Synced in an effect rather than during render — writing a ref while
  // rendering is unsafe under concurrent React.
  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    // Remember what had focus so we can hand it back on close.
    restoreFocusRef.current = document.activeElement as HTMLElement | null;

    // Lock background scroll, compensating for the scrollbar so the page
    // behind doesn't shift sideways when it disappears.
    const { body, documentElement } = document;
    const scrollbarWidth = window.innerWidth - documentElement.clientWidth;
    const prevOverflow = body.style.overflow;
    const prevPadding = body.style.paddingRight;
    body.style.overflow = "hidden";
    if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`;

    // Move focus into the dialog.
    const focusTimer = window.setTimeout(() => {
      const first = panelRef.current?.querySelector<HTMLElement>(FOCUSABLE);
      (first ?? panelRef.current)?.focus();
    }, 0);

    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }

      if (e.key !== "Tab") return;

      // Focus trap: cycle within the dialog instead of escaping to the page.
      const nodes = panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE);
      if (!nodes || nodes.length === 0) return;

      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      const active = document.activeElement;

      if (e.shiftKey && active === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown, true);

    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener("keydown", onKeyDown, true);
      body.style.overflow = prevOverflow;
      body.style.paddingRight = prevPadding;
      restoreFocusRef.current?.focus?.();
    };
  }, [open]);

  const onBackdropPointerDown = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      // Only a press that both starts and ends on the backdrop closes — a
      // drag that began inside the dialog (selecting text) must not.
      if (e.target === e.currentTarget) onClose();
    },
    [onClose]
  );

  if (!open) return null;

  return (
    <div
      onMouseDown={onBackdropPointerDown}
      className={`fixed inset-0 z-50 flex justify-center bg-black/70 p-0 backdrop-blur-[2px] animate-fade-in sm:items-center sm:p-4 ${
        sheetOnMobile ? "items-end" : "items-center p-4"
      }`}
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`flex w-full flex-col overflow-hidden border border-line-strong bg-surface-3 shadow-[var(--shadow-lg)] outline-none ${
          SIZES[size]
        } ${
          sheetOnMobile
            ? "max-h-[92dvh] rounded-t-2xl animate-sheet-in sm:max-h-[85dvh] sm:rounded-2xl sm:animate-scale-in"
            : "max-h-[90dvh] rounded-2xl animate-scale-in"
        }`}
      >
        {/* Grab handle — signals "drag/tap away to dismiss" on phones. */}
        {sheetOnMobile && (
          <div
            aria-hidden="true"
            className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-white/15 sm:hidden"
          />
        )}

        {/* Header */}
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-line px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {icon}
            <div className="min-w-0">
              <h2
                id={titleId}
                className="truncate text-base font-semibold text-text-primary sm:text-lg"
              >
                {title}
              </h2>
              {subtitle && (
                <p className="truncate text-xs text-text-tertiary">{subtitle}</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="-m-1 shrink-0 rounded-lg p-2 text-text-tertiary transition-colors hover:bg-white/5 hover:text-text-primary"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body — the only scrolling region, so the header/footer stay put. */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-6">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="shrink-0 border-t border-line bg-surface-2 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6 sm:pb-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}
