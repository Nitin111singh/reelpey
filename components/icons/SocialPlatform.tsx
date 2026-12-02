import { Facebook, Instagram, Youtube } from "lucide-react";

export type SocialPlatformKey = "INSTAGRAM" | "YOUTUBE" | "FACEBOOK";

export interface SocialPlatformUi {
  label: string;
  Icon: React.ComponentType<{ className?: string }>;
  /** Background classes for a filled round/square badge. */
  gradient: string;
  /** Text color for links / accents. */
  accent: string;
  /** Where the creator should paste the verification code. */
  codeLocation: string;
  inputLabel: string;
  inputPlaceholder: string;
}

export const SOCIAL_PLATFORM_UI: Record<SocialPlatformKey, SocialPlatformUi> = {
  INSTAGRAM: {
    label: "Instagram",
    Icon: Instagram,
    gradient: "bg-linear-to-br from-purple-500 via-pink-500 to-orange-500",
    accent: "text-pink-400",
    codeLocation: "Instagram bio",
    inputLabel: "Instagram Username or Profile URL",
    inputPlaceholder: "@username or instagram.com/username",
  },
  YOUTUBE: {
    label: "YouTube",
    Icon: Youtube,
    gradient: "bg-red-600",
    accent: "text-red-400",
    codeLocation: "YouTube channel description",
    inputLabel: "YouTube Channel Handle or URL",
    inputPlaceholder: "@channel or youtube.com/@channel",
  },
  FACEBOOK: {
    label: "Facebook",
    Icon: Facebook,
    gradient: "bg-blue-600",
    accent: "text-blue-400",
    codeLocation: "Facebook bio / page intro",
    inputLabel: "Facebook Profile or Page URL",
    inputPlaceholder: "facebook.com/yourpage",
  },
};

export function platformUi(platform: string | undefined | null): SocialPlatformUi {
  return SOCIAL_PLATFORM_UI[(platform as SocialPlatformKey) ?? "INSTAGRAM"] ?? SOCIAL_PLATFORM_UI.INSTAGRAM;
}
