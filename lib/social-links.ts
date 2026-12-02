/**
 * Pure URL helpers for the social platforms creators can connect and submit
 * from (Instagram, YouTube, Facebook). No server-only imports, so both API
 * routes and client components can use them.
 */

export type SocialPlatform = "INSTAGRAM" | "YOUTUBE" | "FACEBOOK";

export const SOCIAL_PLATFORMS: SocialPlatform[] = ["INSTAGRAM", "YOUTUBE", "FACEBOOK"];

export const PLATFORM_LABELS: Record<SocialPlatform, string> = {
  INSTAGRAM: "Instagram",
  YOUTUBE: "YouTube",
  FACEBOOK: "Facebook",
};

function toUrl(input: string): URL | null {
  let s = input.trim();
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `https://${s}`;
  try {
    return new URL(s);
  } catch {
    return null;
  }
}

function hostOf(url: URL): string {
  return url.hostname.toLowerCase().replace(/^(www\.|m\.|mobile\.|web\.)/, "");
}

const IG_HOSTS = ["instagram.com"];
const YT_HOSTS = ["youtube.com", "youtu.be", "music.youtube.com"];
const FB_HOSTS = ["facebook.com", "fb.com", "fb.watch"];

// ── Videos / posts ────────────────────────────────────────────────────────────

export interface ParsedVideoLink {
  platform: SocialPlatform;
  /** Platform-native id (IG shortcode, YT video id, FB video id / share code). */
  id: string;
  /**
   * Normalized dedupe key stored in CampaignSubmission.mediaShortcode.
   * Instagram keys stay as the bare shortcode (backward compatible with
   * existing rows); other platforms are prefixed so they can't collide.
   */
  mediaKey: string;
}

const YT_ID_RE = /^[A-Za-z0-9_-]{11}$/;

/** Parse a submitted reel / short / video URL. Returns null when unsupported. */
export function parseVideoLink(input: string): ParsedVideoLink | null {
  const url = toUrl(input);
  if (!url) return null;
  const host = hostOf(url);
  const parts = url.pathname.split("/").filter(Boolean);

  // Instagram: /reel/<code>, /reels/<code>, /p/<code>, /tv/<code>
  // (also /<username>/reel/<code>, which IG sometimes produces)
  if (IG_HOSTS.includes(host)) {
    const types = ["reel", "reels", "p", "tv"];
    const idx = parts.findIndex((p) => types.includes(p.toLowerCase()));
    const code = idx >= 0 ? parts[idx + 1] : undefined;
    if (!code || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
    return { platform: "INSTAGRAM", id: code, mediaKey: code };
  }

  // YouTube: watch?v=, youtu.be/<id>, /shorts/<id>, /live/<id>, /embed/<id>, /v/<id>
  if (YT_HOSTS.includes(host)) {
    let id: string | null = null;
    if (host === "youtu.be") id = parts[0] ?? null;
    else if (parts[0] === "watch") id = url.searchParams.get("v");
    else if (["shorts", "live", "embed", "v"].includes(parts[0] ?? "")) id = parts[1] ?? null;
    if (!id || !YT_ID_RE.test(id)) return null;
    return { platform: "YOUTUBE", id, mediaKey: `yt:${id}` };
  }

  // Facebook
  if (FB_HOSTS.includes(host)) {
    // fb.watch/<code>
    if (host === "fb.watch") {
      const code = parts[0];
      if (!code || !/^[A-Za-z0-9_-]+$/.test(code)) return null;
      return { platform: "FACEBOOK", id: code, mediaKey: `fb:w:${code}` };
    }
    const numeric = (v: string | null | undefined) => (v && /^\d{5,}$/.test(v) ? v : null);

    // /reel/<id>
    if (parts[0] === "reel") {
      const id = numeric(parts[1]);
      if (id) return { platform: "FACEBOOK", id, mediaKey: `fb:${id}` };
    }
    // /watch?v=<id>  or /watch/?v=<id>
    if (parts[0] === "watch") {
      const id = numeric(url.searchParams.get("v"));
      if (id) return { platform: "FACEBOOK", id, mediaKey: `fb:${id}` };
    }
    // /<page>/videos/<id>  or /videos/<id>  (optionally /videos/<slug>/<id>)
    const vIdx = parts.indexOf("videos");
    if (vIdx >= 0) {
      const id = numeric(parts[vIdx + 1]) ?? numeric(parts[vIdx + 2]);
      if (id) return { platform: "FACEBOOK", id, mediaKey: `fb:${id}` };
    }
    // /share/r/<code>, /share/v/<code>, /share/p/<code>
    if (parts[0] === "share" && ["r", "v", "p"].includes(parts[1] ?? "")) {
      const code = parts[2];
      if (code && /^[A-Za-z0-9_-]+$/.test(code)) {
        return { platform: "FACEBOOK", id: code, mediaKey: `fb:s:${code}` };
      }
    }
    // /<page>/posts/<id>
    const pIdx = parts.indexOf("posts");
    if (pIdx >= 0 && parts[pIdx + 1] && /^[A-Za-z0-9_-]+$/.test(parts[pIdx + 1])) {
      const id = parts[pIdx + 1];
      return { platform: "FACEBOOK", id, mediaKey: `fb:p:${id}` };
    }
    return null;
  }

  return null;
}

// ── Profiles / channels ───────────────────────────────────────────────────────

export interface ParsedAccount {
  /** Stored handle / id (what we show as @username). */
  username: string;
  accountUrl: string;
}

export class AccountInputError extends Error {}

const IG_RESERVED = ["p", "reel", "reels", "stories", "explore", "accounts", "tv"];
const FB_RESERVED = [
  "share", "watch", "reel", "reels", "groups", "events", "marketplace", "gaming",
  "photo", "photo.php", "story.php", "permalink.php", "login", "home.php", "videos", "hashtag",
];

/**
 * Normalize a profile / channel input (handle, @handle or URL) for a platform.
 * Throws AccountInputError with a user-facing message when it can't be parsed.
 */
export function parseAccountInput(platform: SocialPlatform, raw: string): ParsedAccount {
  const input = raw.trim();
  if (!input) throw new AccountInputError("Please enter a username or profile URL");

  const looksLikeUrl = /[./]/.test(input) && !input.startsWith("@");
  const url = looksLikeUrl ? toUrl(input) : null;
  const host = url ? hostOf(url) : "";
  const parts = url ? url.pathname.split("/").filter(Boolean) : [];

  if (platform === "INSTAGRAM") {
    let handle = input.replace(/^@/, "");
    if (url && IG_HOSTS.includes(host)) {
      if (!parts[0] || IG_RESERVED.includes(parts[0].toLowerCase())) {
        throw new AccountInputError("Please paste your Instagram profile link, not a post link");
      }
      handle = parts[0];
    } else if (url) {
      throw new AccountInputError("That doesn't look like an Instagram profile link");
    }
    handle = handle.toLowerCase();
    if (!/^[a-z0-9._]{1,30}$/.test(handle)) {
      throw new AccountInputError("Invalid Instagram username format");
    }
    return { username: handle, accountUrl: `https://www.instagram.com/${handle}/` };
  }

  if (platform === "YOUTUBE") {
    if (url) {
      if (!YT_HOSTS.includes(host) || host === "youtu.be") {
        throw new AccountInputError("That doesn't look like a YouTube channel link");
      }
      const first = parts[0] ?? "";
      if (first.startsWith("@")) return ytHandle(first.slice(1));
      if (first === "channel" && parts[1] && /^UC[A-Za-z0-9_-]{22}$/.test(parts[1])) {
        return { username: parts[1], accountUrl: `https://www.youtube.com/channel/${parts[1]}` };
      }
      if ((first === "c" || first === "user") && parts[1] && /^[A-Za-z0-9._-]{1,100}$/.test(parts[1])) {
        return { username: parts[1].toLowerCase(), accountUrl: `https://www.youtube.com/${first}/${parts[1]}` };
      }
      throw new AccountInputError("Please paste your YouTube channel link (e.g. youtube.com/@yourchannel)");
    }
    if (/^UC[A-Za-z0-9_-]{22}$/.test(input)) {
      return { username: input, accountUrl: `https://www.youtube.com/channel/${input}` };
    }
    return ytHandle(input.replace(/^@/, ""));
  }

  // FACEBOOK
  if (url) {
    if (!FB_HOSTS.includes(host) || host === "fb.watch") {
      throw new AccountInputError("That doesn't look like a Facebook profile or page link");
    }
    if (parts[0] === "profile.php") {
      const id = url.searchParams.get("id");
      if (id && /^\d{5,}$/.test(id)) {
        return { username: id, accountUrl: `https://www.facebook.com/profile.php?id=${id}` };
      }
      throw new AccountInputError("Invalid Facebook profile link");
    }
    // /people/<Name>/<id>
    if (parts[0] === "people" && parts[2] && /^\d{5,}$/.test(parts[2])) {
      return { username: parts[2], accountUrl: `https://www.facebook.com/profile.php?id=${parts[2]}` };
    }
    if (!parts[0] || FB_RESERVED.includes(parts[0].toLowerCase())) {
      throw new AccountInputError("Please paste your Facebook profile or page link, not a post link,no username? \nGo to settings&privacy>settings>page setup>username on your fb page");
    }
    return fbHandle(parts[0]);
  }
  return fbHandle(input.replace(/^@/, ""));
}

function ytHandle(h: string): ParsedAccount {
  const handle = h.toLowerCase();
  if (!/^[a-z0-9._-]{3,30}$/.test(handle)) {
    throw new AccountInputError("Invalid YouTube handle format");
  }
  return { username: handle, accountUrl: `https://www.youtube.com/@${handle}` };
}

function fbHandle(h: string): ParsedAccount {
  const handle = h.toLowerCase();
  if (/^\d{5,}$/.test(handle)) {
    return { username: handle, accountUrl: `https://www.facebook.com/profile.php?id=${handle}` };
  }
  if (!/^[a-z0-9.\-]{2,80}$/.test(handle)) {
    throw new AccountInputError("Invalid Facebook username format");
  }
  return { username: handle, accountUrl: `https://www.facebook.com/${handle}` };
}

// ── Earnings ──────────────────────────────────────────────────────────────────

/**
 * Earnings for a submission from its views, using the campaign's
 * "fee per 1M views" (feePerCreator), capped at maxEarningPerPostPerCreator
 * when that cap is > 0. Rounded to 2 decimals.
 */
export function calculateEarnings(
  views: number,
  feePerMillion: number,
  maxPerPost: number,
): number {
  if (!Number.isFinite(views) || views <= 0 || !feePerMillion) return 0;
  let amount = (views / 1_000_000) * feePerMillion;
  if (maxPerPost > 0) amount = Math.min(amount, maxPerPost);
  return Math.round(amount * 100) / 100;
}
