"use client";

import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import DiscordIcon from "@/components/icons/DiscordIcon";
import InstagramIcon from "@/components/icons/InstagramIcon";
import { CONTACT_EMAIL, CONTACT_LINKS } from "@/config/contact";

const NAV_LINKS = [
  { label: "How It Works", href: "/#how-it-works" },
  { label: "For Brands", href: "/#for-brands" },
  { label: "Launch Campaign", href: "/#campaign-request" },
] as const;

const SOCIALS = [
  {
    label: "Instagram",
    href: CONTACT_LINKS.instagram,
    Icon: InstagramIcon,
    hover: "hover:border-cosmic-pink/40 hover:text-cosmic-pink",
  },
  {
    label: "Discord",
    href: CONTACT_LINKS.discord,
    Icon: DiscordIcon,
    hover: "hover:border-cosmic-blue/40 hover:text-cosmic-blue",
  },
] as const;

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  /*
   * Scroll listener. Two details matter for smoothness:
   *  - `passive` so the browser never waits on us before scrolling.
   *  - the state is a boolean and we only set it when it actually flips, so a
   *    long scroll causes two renders, not two thousand.
   */
  useEffect(() => {
    let frame = 0;

    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        setScrolled((prev) => {
          const next = window.scrollY > 16;
          return prev === next ? prev : next;
        });
      });
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  // Escape closes the mobile menu and returns focus to the toggle, and the
  // page behind it can't scroll while it's open.
  useEffect(() => {
    if (!mobileOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        toggleRef.current?.focus();
      }
    };

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [mobileOpen]);

  const close = () => setMobileOpen(false);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-[background-color,box-shadow,padding] duration-300 ${
        scrolled
          ? "glass py-2.5 shadow-[var(--shadow-md)]"
          : "bg-transparent py-4"
      }`}
    >
      <nav
        aria-label="Main"
        className="container-page flex items-center justify-between gap-4"
      >
        {/* Logo */}
        <Link
          href="/"
          className="group flex shrink-0 items-center gap-2.5 rounded-lg"
          aria-label="Reelpey home"
        >
          <Image
            src="/logo.png"
            alt=""
            width={36}
            height={36}
            // Small, above the fold, and the only image in the header — but not
            // the LCP element (the hero headline is), so no `priority`.
            className="h-9 w-9 rounded-xl object-cover ring-1 ring-white/10 transition-shadow group-hover:ring-brand/40"
          />
          <span className="text-lg font-bold tracking-tight text-white sm:text-xl">
            Reelpey
          </span>
        </Link>

        {/*
          Desktop nav switches in at lg, not md: with the social icons the full
          row doesn't fit a 768px tablet, which gets the mobile menu instead.
        */}
        <div className="hidden items-center gap-7 lg:flex">
          {NAV_LINKS.map(({ label, href }) => (
            <Link
              key={label}
              href={href}
              className="rounded text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
            >
              {label}
            </Link>
          ))}
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="rounded text-sm font-medium text-text-secondary transition-colors hover:text-text-primary"
          >
            Contact
          </a>
        </div>

        <div className="hidden items-center gap-3 lg:flex">
          <div className="flex items-center gap-2">
            {SOCIALS.map(({ label, href, Icon, hover }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Reelpey on ${label}`}
                className={`flex h-9 w-9 items-center justify-center rounded-full border border-line text-text-secondary transition-colors ${hover}`}
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>

          <span className="h-5 w-px bg-line" aria-hidden="true" />

          <Link
            href="/login"
            className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
          >
            Join as Creator
          </Link>
        </div>

        {/* Mobile toggle — 44px target */}
        <button
          ref={toggleRef}
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="-mr-2 flex h-11 w-11 items-center justify-center rounded-xl text-text-primary transition-colors hover:bg-white/5 lg:hidden"
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          aria-controls="mobile-menu"
        >
          {mobileOpen ? (
            <X className="h-6 w-6" />
          ) : (
            <Menu className="h-6 w-6" />
          )}
        </button>
      </nav>

      {/* Mobile menu */}
      {mobileOpen && (
        <>
          {/* Tap anywhere outside to dismiss. */}
          <div
            className="fixed inset-0 top-0 -z-10 bg-black/50 lg:hidden"
            onClick={close}
            aria-hidden="true"
          />
          <div
            id="mobile-menu"
            className="glass mx-4 mt-2 max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-2xl p-5 animate-fade-in-up lg:hidden"
          >
            <ul className="flex flex-col">
              {NAV_LINKS.map(({ label, href }) => (
                <li key={label}>
                  <Link
                    href={href}
                    onClick={close}
                    className="flex min-h-11 items-center rounded-lg px-1 text-[15px] font-medium text-text-secondary transition-colors hover:text-text-primary"
                  >
                    {label}
                  </Link>
                </li>
              ))}
              <li>
                <a
                  href={`mailto:${CONTACT_EMAIL}`}
                  onClick={close}
                  className="flex min-h-11 items-center rounded-lg px-1 text-[15px] font-medium text-text-secondary transition-colors hover:text-text-primary"
                >
                  Contact
                </a>
              </li>
            </ul>

            <Link
              href="/login"
              onClick={close}
              className="mt-4 flex h-12 w-full items-center justify-center rounded-lg bg-brand text-sm font-semibold text-white transition-colors hover:bg-brand-strong"
            >
              Join as Creator
            </Link>

            <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
              {SOCIALS.map(({ label, href, Icon, hover }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Reelpey on ${label}`}
                  onClick={close}
                  className={`flex h-11 w-11 items-center justify-center rounded-full border border-line text-text-secondary transition-colors ${hover}`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              ))}
            </div>
          </div>
        </>
      )}
    </header>
  );
}
