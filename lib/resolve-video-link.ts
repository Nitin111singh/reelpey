import "server-only";
import { parseVideoLink, type ParsedVideoLink } from "@/lib/social-links";

/**
 * Facebook share links (facebook.com/share/r/<code>, /share/v/<code>,
 * fb.watch/<code>) get a NEW random code every time someone taps "Share", so
 * two different links can point to the same reel. To dedupe correctly we follow
 * the share redirect to the canonical URL (e.g. facebook.com/reel/<numericId>)
 * and key the submission on that numeric id.
 *
 * Best effort: if Facebook won't resolve the link (blocked, timeout, network)
 * we fall back to the share-code key so the submission still works.
 */

const TIMEOUT_MS = 6_000;
/** Whole-resolve budget across all attempts/hops, so a slow Facebook can't stall a submission. */
const TOTAL_BUDGET_MS = 8_000;
const MAX_HOPS = 4;

// Facebook answers its own link-preview crawler with a clean 302; a full set of
// browser navigation headers also works. A bare browser UA gets HTTP 400.
const ATTEMPTS: Record<string, string>[] = [
  { "User-Agent": "facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)" },
  {
    "User-Agent":
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
    Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "en-US,en;q=0.9",
    "Sec-Fetch-Mode": "navigate",
    "Sec-Fetch-Dest": "document",
    "Sec-Fetch-Site": "none",
  },
];

const FB_HOST_RE = /(^|\.)(facebook\.com|fb\.com|fb\.watch)$/i;

function isFacebookHost(u: string): boolean {
  try {
    const { protocol, hostname } = new URL(u);
    return (protocol === "https:" || protocol === "http:") && FB_HOST_RE.test(hostname);
  } catch {
    return false;
  }
}

function isFacebookShareKey(parsed: ParsedVideoLink): boolean {
  return parsed.platform === "FACEBOOK" && /^fb:[sw]:/.test(parsed.mediaKey);
}

/** A canonical (numeric-id) Facebook link inside a redirect target, incl. login `next=`. */
function canonicalFrom(location: string): ParsedVideoLink | null {
  const direct = parseVideoLink(location);
  if (direct && direct.platform === "FACEBOOK" && !isFacebookShareKey(direct)) return direct;
  try {
    const next = new URL(location).searchParams.get("next");
    if (next) {
      const inner = parseVideoLink(next);
      if (inner && inner.platform === "FACEBOOK" && !isFacebookShareKey(inner)) return inner;
    }
  } catch {
    /* ignore */
  }
  return null;
}

async function followShare(
  startUrl: string,
  headers: Record<string, string>,
  deadline: number,
): Promise<ParsedVideoLink | null> {
  let url = startUrl;
  for (let hop = 0; hop < MAX_HOPS; hop++) {
    const remaining = deadline - Date.now();
    if (remaining < 250) return null;
    const res = await fetch(url, {
      method: "GET",
      headers,
      redirect: "manual",
      cache: "no-store",
      signal: AbortSignal.timeout(Math.min(TIMEOUT_MS, remaining)),
    });
    // Don't download the body; we only need the Location header.
    res.body?.cancel().catch(() => {});
    const location = res.headers.get("location");
    if (res.status < 300 || res.status >= 400 || !location) return null;
    const abs = new URL(location, url).toString();
    const canonical = canonicalFrom(abs);
    if (canonical) return canonical;
    // Never let a redirect steer this server-side request off Facebook (SSRF).
    if (!isFacebookHost(abs)) return null;
    url = abs;
  }
  return null;
}

/**
 * Parse a submitted link and, for Facebook share links, resolve it to the
 * canonical video id. Returns null when the link isn't a supported video URL.
 */
export async function resolveVideoLink(input: string): Promise<ParsedVideoLink | null> {
  const parsed = parseVideoLink(input);
  if (!parsed || !isFacebookShareKey(parsed)) return parsed;

  let startUrl = input.trim();
  if (!/^https?:\/\//i.test(startUrl)) startUrl = `https://${startUrl}`;

  const deadline = Date.now() + TOTAL_BUDGET_MS;
  for (const headers of ATTEMPTS) {
    if (Date.now() >= deadline) break;
    try {
      const canonical = await followShare(startUrl, headers, deadline);
      if (canonical) return canonical;
    } catch (err) {
      console.warn("[resolve-video-link] facebook share resolve failed:", err instanceof Error ? err.message : err);
    }
  }
  console.warn(`[resolve-video-link] could not resolve facebook share link, using share code: ${parsed.mediaKey}`);
  return parsed;
}
