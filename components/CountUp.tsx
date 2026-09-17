"use client";

import { useEffect, useRef, useState } from "react";

interface CountUpProps {
  to: number;
  /**
   * Locale for digit grouping. A plain string rather than a formatter function
   * so Server Components can render this without a serialization error.
   */
  locale?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Animates a number up to `to` the first time it scrolls into view.
 *
 * Deliberately tiny: this is the only client code in an otherwise
 * server-rendered stats section, so the section's markup, icons and copy all
 * stay out of the browser bundle.
 *
 * The final value is server-rendered as the initial state, which means the
 * correct number is in the HTML for crawlers and for anyone whose JS hasn't
 * run yet — the animation only ever replays it.
 */
export default function CountUp({
  to,
  locale = "en-US",
  durationMs = 1600,
  className,
}: CountUpProps) {
  const ref = useRef<HTMLSpanElement>(null);
  // Start at the final value so SSR and the first client render agree — no
  // hydration mismatch, and no flash of "0" if the animation never runs.
  const [value, setValue] = useState(to);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Respect the OS-level motion preference: just show the number.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let frame = 0;
    let started = false;

    const run = () => {
      const start = performance.now();
      setValue(0);

      const step = (now: number) => {
        const progress = Math.min((now - start) / durationMs, 1);
        // easeOutCubic
        const eased = 1 - Math.pow(1 - progress, 3);
        setValue(Math.round(eased * to));
        if (progress < 1) frame = requestAnimationFrame(step);
      };

      frame = requestAnimationFrame(step);
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting || started) return;
        started = true;
        observer.disconnect();
        run();
      },
      { threshold: 0.35 }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, [to, durationMs]);

  return (
    <span ref={ref} className={className}>
      {value.toLocaleString(locale)}
    </span>
  );
}
