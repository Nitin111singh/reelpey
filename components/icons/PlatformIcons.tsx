import { Facebook, Globe, Youtube } from "lucide-react";
import InstagramIcon from "@/components/icons/InstagramIcon";
import TikTokIcon from "@/components/icons/TikTokIcon";

/** Maps a Platform enum value to its glyph. */
const GLYPHS: Record<string, React.ComponentType<{ className?: string }>> = {
  INSTAGRAM: InstagramIcon,
  TIKTOK: TikTokIcon,
  YOUTUBE: Youtube,
  FACEBOOK: Facebook,
  TWITTER: XIcon,
};

function XIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className={className}
    >
      <path d="M18.24 2.25h3.3l-7.2 8.24 8.48 11.26h-6.64l-5.2-6.81-5.96 6.81H1.71l7.71-8.82L1.29 2.25h6.81l4.7 6.22 5.44-6.22Zm-1.16 17.52h1.83L7.01 4.12H5.05l12.03 15.65Z" />
    </svg>
  );
}

/**
 * Row of monochrome platform glyphs under a campaign title.
 *
 * Decorative alongside the campaign name — the platforms are also stated in
 * text on the detail page, so this row is hidden from assistive tech rather
 * than read out as a list of icon names.
 */
export default function PlatformIcons({
  platforms,
  max = 4,
  className = "",
}: {
  platforms: string[];
  max?: number;
  className?: string;
}) {
  const shown = platforms.slice(0, max);
  const extra = platforms.length - shown.length;

  return (
    <span
      aria-hidden="true"
      className={`inline-flex items-center gap-1.5 text-text-tertiary ${className}`}
    >
      {shown.map((p) => {
        const Glyph = GLYPHS[p] ?? Globe;
        return <Glyph key={p} className="h-3.5 w-3.5" />;
      })}
      {extra > 0 && (
        <span className="text-[10px] font-medium leading-none">+{extra}</span>
      )}
    </span>
  );
}
