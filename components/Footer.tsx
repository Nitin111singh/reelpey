import Link from "next/link";
import Image from "next/image";
import DiscordIcon from "@/components/icons/DiscordIcon";
import InstagramIcon from "@/components/icons/InstagramIcon";
import { CONTACT_EMAIL, CONTACT_LINKS } from "@/config/contact";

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

const FOOTER_COLUMNS = [
  {
    title: "Platform",
    links: [
      { label: "How It Works", href: "/#how-it-works" },
      { label: "For Brands", href: "/#for-brands" },
      { label: "Launch a Campaign", href: "/#campaign-request" },
      { label: "Join as Creator", href: "/login" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "Contact Us", href: `mailto:${CONTACT_EMAIL}` },
      { label: "Support", href: CONTACT_LINKS.discord },
      { label: "Creator Community", href: CONTACT_LINKS.discord },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy" },
      { label: "Terms of Service", href: "/terms" },
    ],
  },
] as const;

export default function Footer() {
  return (
    <footer className="relative border-t border-line">
      <div className="container-page py-14 sm:py-16">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-5">
          {/* Brand column — full width on phones, then a third of the row. */}
          <div className="col-span-2">
            <Link
              href="/"
              className="mb-4 inline-flex items-center gap-2"
              aria-label="Reelpey home"
            >
              <Image
                src="/logo.png"
                alt=""
                width={32}
                height={32}
                loading="lazy"
                className="h-8 w-8 rounded-lg object-cover ring-1 ring-white/10"
              />
              <span className="text-lg font-bold text-white">
                Reelpey
              </span>
            </Link>

            <p className="max-w-xs text-sm leading-relaxed text-text-tertiary">
              Turning seconds into sales. The performance-based creator
              marketing platform — get paid for every verified view your content
              generates.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link
                href="/#campaign-request"
                className="inline-flex h-10 items-center rounded-lg bg-brand px-4 text-xs font-semibold text-white transition-colors hover:bg-brand-strong"
              >
                Launch Campaign
              </Link>
              <Link
                href="/login"
                className="inline-flex h-10 items-center rounded-lg border border-line-strong px-4 text-xs font-semibold text-text-secondary transition-colors hover:bg-white/[0.04] hover:text-text-primary"
              >
                Join as Creator
              </Link>
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-3">
              {SOCIALS.map(({ label, href, Icon, hover }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Reelpey on ${label}`}
                  className={`flex h-10 w-10 items-center justify-center rounded-full border border-line text-text-tertiary transition-colors ${hover}`}
                >
                  <Icon className="h-[18px] w-[18px]" />
                </a>
              ))}
              <a
                href={`mailto:${CONTACT_EMAIL}`}
                className="break-all text-xs text-text-tertiary transition-colors hover:text-text-secondary"
              >
                {CONTACT_EMAIL}
              </a>
            </div>
          </div>

          {FOOTER_COLUMNS.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="mb-4 text-sm font-semibold text-text-primary">
                {title}
              </h2>
              <ul className="space-y-1">
                {links.map((link) => {
                  const external = link.href.startsWith("http");
                  return (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        target={external ? "_blank" : undefined}
                        rel={external ? "noopener noreferrer" : undefined}
                        /* inline-flex + min-h gives these standalone links a
                           real tap target instead of a 17px text box. */
                        className="inline-flex min-h-9 items-center text-sm text-text-tertiary transition-colors hover:text-text-secondary"
                      >
                        {link.label}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-3 border-t border-line pt-8 sm:flex-row">
          <p className="text-xs text-text-tertiary">
            © {new Date().getFullYear()} Reelpey. All rights reserved.
          </p>
          <p className="text-xs text-text-tertiary">
            Built for creators and the brands that back them.
          </p>
        </div>
      </div>
    </footer>
  );
}
