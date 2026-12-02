import "server-only";
import { parseVideoLink, type ParsedVideoLink } from "@/lib/social-links";
import { getSetting } from "@/lib/app-settings";

/**
 * Best-effort, free view-count fetching for submitted videos.
 *
 * Reliability by platform:
 *  - YouTube   — reliable. Uses the official Data API v3 when a YouTube API key
 *                is set (Admin > Settings or YOUTUBE_API_KEY env) (free, 10k units/day, 1 unit per lookup), otherwise
 *                YouTube's public InnerTube player endpoint, then the watch
 *                page HTML.
 *  - Instagram — reliable only with an Instagram session ID set (Admin >
 *                Settings or INSTAGRAM_SESSIONID env; logged-in app
 *                API). Without it: logged-out web GraphQL (with csrf/LSD tokens
 *                bootstrapped from the reel page), then the public embed page.
 *                Instagram blocks/rate-limits logged-out server traffic, so
 *                those can fail.
 *  - Facebook  — scrapes the video page, logged in when Facebook cookies are
 *                set in Admin > Settings (FACEBOOK_COOKIE). Logged out, Facebook
 *                often serves a login wall, so expect frequent misses.
 *
 * On failure an error is thrown with a human-readable message; the admin can
 * always type the views in manually.
 */

export class ViewFetchError extends Error {}

export interface FetchViewsResult {
  platform: ParsedVideoLink["platform"];
  views: number;
  /** Which strategy produced the number (for debugging / UI hint). */
  source: string;
}

const BROWSER_UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36";
const IG_APP_ID = "936619743392459";
const TIMEOUT_MS = 10_000;

async function http(url: string, init: RequestInit = {}): Promise<Response> {
  return fetch(url, {
    ...init,
    redirect: "follow",
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

function toInt(v: unknown): number | null {
  if (typeof v === "number" && Number.isFinite(v) && v >= 0) return Math.floor(v);
  if (typeof v === "string" && /^\d+$/.test(v)) return parseInt(v, 10);
  return null;
}

/** Return the largest integer captured by any of the regexes, or null. */
function firstMatchInt(html: string, patterns: RegExp[]): number | null {
  for (const re of patterns) {
    const m = html.match(re);
    if (m) {
      const n = toInt(m[1]);
      if (n !== null) return n;
    }
  }
  return null;
}

/** "1.2M views" / "12,345 views" / "3K plays" → number */
function parseHumanCount(text: string): number | null {
  const m = text.replace(/,/g, "").match(/([\d.]+)\s*([KMB])?/i);
  if (!m) return null;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n)) return null;
  const mult = { K: 1e3, M: 1e6, B: 1e9 }[(m[2] ?? "").toUpperCase() as "K" | "M" | "B"] ?? 1;
  return Math.round(n * mult);
}

type Strategy = { name: string; run: () => Promise<number | null> };

async function runStrategies(strategies: Strategy[]): Promise<{ views: number; source: string } | null> {
  for (const s of strategies) {
    try {
      const v = await s.run();
      if (v !== null) return { views: v, source: s.name };
      console.warn(`[view-fetch] ${s.name}: skipped / no count found`);
    } catch (err) {
      console.warn(`[view-fetch] ${s.name} failed:`, err instanceof Error ? err.message : err);
    }
  }
  return null;
}

// ── YouTube ─────────────────────────────────────────────────────────────────

async function ytDataApi(id: string): Promise<number | null> {
  const key = await getSetting("YOUTUBE_API_KEY");
  if (!key) return null;
  const res = await http(
    `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}`,
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return toInt(data?.items?.[0]?.statistics?.viewCount);
}

async function ytInnertube(id: string): Promise<number | null> {
  const res = await http("https://www.youtube.com/youtubei/v1/player?prettyPrint=false", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "User-Agent": BROWSER_UA,
      "Accept-Language": "en-US,en;q=0.9",
    },
    body: JSON.stringify({
      videoId: id,
      context: { client: { clientName: "WEB", clientVersion: "2.20241201.00.00", hl: "en", gl: "US" } },
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return toInt(data?.videoDetails?.viewCount);
}

async function ytWatchPage(id: string): Promise<number | null> {
  const res = await http(`https://www.youtube.com/watch?v=${encodeURIComponent(id)}&hl=en`, {
    headers: {
      "User-Agent": BROWSER_UA,
      "Accept-Language": "en-US,en;q=0.9",
      // Skip the EU cookie-consent interstitial.
      Cookie: "CONSENT=YES+1; SOCS=CAI",
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  return firstMatchInt(html, [
    /"videoDetails":\{[^]*?"viewCount":"(\d+)"/,
    /<meta itemprop="interactionCount" content="(\d+)"/,
    /"viewCount":"(\d+)"/,
  ]);
}

// ── Instagram ───────────────────────────────────────────────────────────────

function igMediaViews(media: Record<string, unknown> | null | undefined): number | null {
  if (!media) return null;
  // Reels show "plays"/views; older videos use video_view_count.
  return (
    toInt(media.ig_play_count) ??
    toInt(media.play_count) ??
    toInt(media.video_play_count) ??
    toInt(media.video_view_count) ??
    toInt(media.view_count)
  );
}

/** Instagram view-count keys, in plain and JSON-escaped (\"key\":123) form. */
const IG_COUNT_PATTERNS: RegExp[] = ["ig_play_count", "play_count", "video_play_count", "video_view_count", "view_count"]
  .flatMap((k) => [new RegExp(`"${k}":(\\d+)`), new RegExp(`\\\\"${k}\\\\":(\\d+)`)]);

/** Shortcode → numeric media id (base64-style alphabet). */
function igShortcodeToMediaId(shortcode: string): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  let id = BigInt(0);
  for (const ch of shortcode.slice(0, 11)) {
    const i = alphabet.indexOf(ch);
    if (i < 0) throw new Error(`invalid shortcode char "${ch}"`);
    id = id * BigInt(64) + BigInt(i);
  }
  return id.toString();
}

/**
 * Optional, most reliable: Instagram's app API with a logged-in session.
 * Enabled only when INSTAGRAM_SESSIONID is set (the `sessionid` cookie of an
 * Instagram account, ideally a dedicated one).
 */
async function igAppApiWithSession(shortcode: string): Promise<number | null> {
  const sessionId = await getSetting("INSTAGRAM_SESSIONID");
  if (!sessionId) return null;
  const mediaId = igShortcodeToMediaId(shortcode);
  const res = await http(`https://i.instagram.com/api/v1/media/${mediaId}/info/`, {
    headers: {
      "User-Agent":
        "Instagram 309.1.0.41.113 Android (33/13; 420dpi; 1080x2400; samsung; SM-G991B; o1s; exynos2100; en_US; 541635890)",
      "X-IG-App-ID": "567067343352427",
      Accept: "application/json",
      Cookie: `sessionid=${sessionId}`,
    },
  });
  if (res.status === 401 || res.status === 403) {
    throw new Error(`HTTP ${res.status} (Instagram session ID expired or invalid? Update it in Admin > Settings)`);
  }
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  const views = igMediaViews(data?.items?.[0]);
  if (views === null) throw new Error("no view count in media info (not a video?)");
  return views;
}

/** Collect Set-Cookie name=value pairs from a response. */
function cookiesFrom(res: Response): Record<string, string> {
  const out: Record<string, string> = {};
  const list =
    typeof (res.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie === "function"
      ? (res.headers as Headers & { getSetCookie: () => string[] }).getSetCookie()
      : (res.headers.get("set-cookie") ?? "").split(/,(?=\s*[A-Za-z0-9_]+=)/);
  for (const c of list) {
    const m = c.match(/^\s*([^=;\s]+)=([^;]*)/);
    if (m && m[2] && m[2] !== '""') out[m[1]] = m[2];
  }
  return out;
}

/**
 * Logged-out web GraphQL, done the way instagram.com does it: first load the
 * reel page to get the csrftoken cookie + LSD token, then query with them.
 * (Without those Instagram answers 403.) The bootstrap page itself is also
 * scanned for counts, since it sometimes embeds them.
 */
async function igGraphql(shortcode: string): Promise<number | null> {
  const pageUrl = `https://www.instagram.com/reel/${shortcode}/`;
  const page = await http(pageUrl, {
    headers: {
      "User-Agent": BROWSER_UA,
      Accept: "text/html,application/xhtml+xml",
      "Accept-Language": "en-US,en;q=0.9",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
      "Sec-Fetch-Dest": "document",
    },
  });
  if (!page.ok) throw new Error(`bootstrap HTTP ${page.status}`);
  const html = await page.text();

  const fromPage = firstMatchInt(html, IG_COUNT_PATTERNS);
  if (fromPage !== null) return fromPage;

  const cookies = cookiesFrom(page);
  const lsd =
    html.match(/"LSD",\[\],\{"token":"([^"]+)"/)?.[1] ??
    html.match(/name="lsd" value="([^"]+)"/)?.[1] ??
    html.match(/"lsd":"([^"]+)"/)?.[1];
  const csrf = cookies.csrftoken ?? html.match(/"csrf_token":"([^"]+)"/)?.[1];
  if (!lsd && !csrf) throw new Error("no lsd/csrf token on page (login wall)");

  const body = new URLSearchParams({
    av: "0",
    __d: "www",
    __user: "0",
    __a: "1",
    ...(lsd ? { lsd } : {}),
    fb_api_caller_class: "RelayModern",
    fb_api_req_friendly_name: "PolarisPostActionLoadPostQueryQuery",
    variables: JSON.stringify({
      shortcode,
      fetch_tagged_user_count: null,
      hoisted_comment_id: null,
      hoisted_reply_id: null,
    }),
    server_timestamps: "true",
    doc_id: "8845758582119845",
  });
  const cookieHeader = Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ");

  const res = await http("https://www.instagram.com/graphql/query", {
    method: "POST",
    headers: {
      "User-Agent": BROWSER_UA,
      "Content-Type": "application/x-www-form-urlencoded",
      "X-IG-App-ID": IG_APP_ID,
      "X-ASBD-ID": "129477",
      ...(lsd ? { "X-FB-LSD": lsd } : {}),
      ...(csrf ? { "X-CSRFToken": csrf } : {}),
      "X-FB-Friendly-Name": "PolarisPostActionLoadPostQueryQuery",
      Accept: "*/*",
      Origin: "https://www.instagram.com",
      Referer: pageUrl,
      ...(cookieHeader ? { Cookie: cookieHeader } : {}),
    },
    body,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const text = await res.text();
  let data: { data?: { xdt_shortcode_media?: Record<string, unknown>; shortcode_media?: Record<string, unknown> } };
  try {
    data = JSON.parse(text.replace(/^for \(;;\);/, ""));
  } catch {
    throw new Error("non-JSON response (login wall)");
  }
  const media = data?.data?.xdt_shortcode_media ?? data?.data?.shortcode_media;
  if (!media) throw new Error("no media in response (private, deleted or blocked)");
  const views = igMediaViews(media);
  if (views === null) throw new Error("media has no view count (not a video?)");
  return views;
}

/** Public embed page; often served even when the main site is walled. */
async function igEmbed(shortcode: string): Promise<number | null> {
  const res = await http(`https://www.instagram.com/p/${shortcode}/embed/captioned/`, {
    headers: { "User-Agent": BROWSER_UA, "Accept-Language": "en-US,en;q=0.9", Accept: "text/html" },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const n = firstMatchInt(html, IG_COUNT_PATTERNS);
  if (n !== null) return n;
  const human = html.match(/([\d.,]+\s*[KMB]?)\s*(?:views|plays)\b/i);
  if (human) return parseHumanCount(human[1]);
  throw new Error(`no view count in embed page (${html.length} bytes)`);
}

// ── Facebook ────────────────────────────────────────────────────────────────

/** Normalize a pasted Facebook cookie: "c_user=..; xs=.." or a full Cookie header. */
function normalizeFbCookie(raw: string): string {
  return raw
    .replace(/^cookie:\s*/i, "")
    .split(/;\s*/)
    .map((p) => p.trim())
    .filter((p) => /^[A-Za-z0-9_]+=/.test(p))
    .join("; ");
}

const MOBILE_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36";

async function fbGet(
  url: string,
  cookie?: string | null,
  ua: string = BROWSER_UA,
): Promise<{ html: string; finalUrl: string }> {
  const res = await http(url, {
    headers: {
      "User-Agent": ua,
      "Accept-Language": "en-US,en;q=0.9",
      Accept: "text/html,application/xhtml+xml",
      "Sec-Fetch-Mode": "navigate",
      "Sec-Fetch-Site": "none",
      "Sec-Fetch-Dest": "document",
      ...(cookie ? { Cookie: normalizeFbCookie(cookie) } : {}),
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return { html: await res.text(), finalUrl: res.url || url };
}

const FB_NUM_PATTERNS: RegExp[] = [
  /"video_view_count":(\d+)/,
  /"play_count":(\d+)/,
  /"playCount":(\d+)/,
  /"view_count":(\d+)/,
  /"viewCount":(\d+)/,
  /"[A-Za-z_]*play_count[A-Za-z_]*":(\d+)/,
  /"[A-Za-z_]*view_count[A-Za-z_]*":(\d+)/,
  /"[A-Za-z_]*play_count[A-Za-z_]*":"(\d+)"/,
];
const FB_HUMAN_PATTERNS: RegExp[] = [
  /"[A-Za-z_]*play_count[A-Za-z_]*":"([\d.,]+\s*[KMB]?)"/i,
  /"[A-Za-z_]*view_count[A-Za-z_]*":"([\d.,]+\s*[KMB]?)"/i,
  /"text":"([\d.,]+\s*[KMB]?)\s*(?:views|plays)"/i,
  />([\d.,]+\s*[KMB]?)\s*(?:views|plays)</i,
];

function fbCountIn(text: string): number | null {
  const n = firstMatchInt(text, FB_NUM_PATTERNS);
  if (n !== null) return n;
  for (const re of FB_HUMAN_PATTERNS) {
    const m = text.match(re);
    if (m) {
      const v = parseHumanCount(m[1]);
      if (v !== null) return v;
    }
  }
  return null;
}

/**
 * Pages also carry suggested reels with their own counts, so only look in a
 * window around occurrences of the target video id (whole page if unknown).
 */
function fbCountNear(html: string, videoId: string | null, radius = 3000): number | null {
  if (!videoId) return fbCountIn(html);
  const needle = `"${videoId}"`;
  let i = html.indexOf(needle);
  while (i >= 0) {
    const n = fbCountIn(html.slice(Math.max(0, i - radius), i + radius));
    if (n !== null) return n;
    i = html.indexOf(needle, i + needle.length);
  }
  return null;
}

function fbIsWalled(html: string): boolean {
  return /login_form|"isLoggedIn":false|\/login\/\?next=/.test(html);
}

async function fbDebugSave(stage: string, html: string): Promise<void> {
  if (process.env.NODE_ENV === "production") return;
  try {
    const { writeFileSync } = await import("fs");
    const { join } = await import("path");
    const { tmpdir } = await import("os");
    const file = join(tmpdir(), `reelpey-fb-debug-${stage}.html`);
    writeFileSync(file, html);
    console.warn(`[view-fetch] facebook ${stage} page saved for debugging: ${file}`);
  } catch {
    // ignore
  }
}

/** Numeric video id from a /reel/<id>, /videos/<id> or ?v=<id> URL. */
function fbVideoIdFromUrl(u: string): string | null {
  return (
    u.match(/\/reel\/(\d{5,})/)?.[1] ??
    u.match(/\/videos\/(?:[^/]+\/)?(\d{5,})/)?.[1] ??
    u.match(/[?&]v=(\d{5,})/)?.[1] ??
    null
  );
}

/**
 * Reels tab tiles: each tile carries `"id":"<videoId>"},"video_owner_type"`
 * followed (~700 chars later) by its `"play_count_reduced":"<n>"`. Pair each
 * count with the closest preceding tile id, so neighbours never get mixed up.
 */
function fbReelsTabCounts(html: string): Map<string, number> {
  const out = new Map<string, number>();
  const idRe = /"id":"(\d{5,})"\},"video_owner_type"/g;
  const ids: { id: string; at: number }[] = [];
  for (const m of html.matchAll(idRe)) ids.push({ id: m[1], at: m.index ?? 0 });
  for (const m of html.matchAll(/"play_count_reduced":"([^"]+)"/g)) {
    const at = m.index ?? 0;
    let owner: { id: string; at: number } | null = null;
    for (const t of ids) {
      if (t.at < at) owner = t;
      else break;
    }
    if (!owner || at - owner.at > 3000 || out.has(owner.id)) continue;
    const n = /^\d+$/.test(m[1]) ? parseInt(m[1], 10) : parseHumanCount(m[1]);
    if (n !== null) out.set(owner.id, n);
  }
  return out;
}

/** Owner (profile/page) id of a video, from the reel/video page payload. */
function fbOwnerIdFor(html: string, videoId: string): string | null {
  // Most reliable: the story id is base64("S:_I<ownerId>:VK:<videoId>").
  for (const m of html.matchAll(/"id":"(UzpfS[A-Za-z0-9+/=]{20,})"/g)) {
    try {
      const decoded = Buffer.from(m[1], "base64").toString("utf8");
      const hit = decoded.match(/^S:_I(\d{5,}):VK:(\d{5,})$/);
      if (hit && hit[2] === videoId) return hit[1];
    } catch {
      // ignore
    }
  }
  const ownerRe = /"owner":\{"__typename":"(?:User|Page)"[^}]*?"id":"(\d{5,})"/g;
  const first = html.indexOf(`"${videoId}"`);
  let best: { id: string; dist: number } | null = null;
  for (const m of html.matchAll(ownerRe)) {
    const dist = first >= 0 ? Math.abs((m.index ?? 0) - first) : 0;
    if (!best || dist < best.dist) best = { id: m[1], dist };
  }
  return best?.id ?? null;
}

/**
 * Facebook view counts, logged in (cookies) or logged out:
 *  1. the submitted reel/video page itself
 *  2. the classic watch page (/watch/?v=<id>), which prints "X views"
 *  3. the creator's Reels tab, where each tile shows its play count
 *     (only finds reels recent enough to be in the first batch)
 */
async function fbFetchViews(url: string, cookie?: string | null): Promise<number | null> {
  const tag = cookie ? "logged-in" : "logged-out";
  const page = await fbGet(url, cookie);
  if (fbIsWalled(page.html)) throw new Error("login wall (set Facebook cookies in Admin > Settings)");

  const videoId = fbVideoIdFromUrl(url) ?? fbVideoIdFromUrl(page.finalUrl);
  const direct = fbCountNear(page.html, videoId);
  if (direct !== null) return direct;
  if (!videoId) {
    await fbDebugSave(`${tag}-page`, page.html);
    throw new Error("no view count on page and no video id found");
  }

  // Mobile website: a lighter page that often renders counts the desktop page loads lazily.
  const mobile = await fbGet(`https://m.facebook.com/reel/${videoId}/`, cookie, MOBILE_UA).catch(() => null);
  if (mobile && !fbIsWalled(mobile.html)) {
    // The mobile page embeds JSON as escaped strings (\"id\":\"...\"); unescape first.
    const n = fbCountNear(mobile.html, videoId) ?? fbCountNear(mobile.html.replace(/\\"/g, '"'), videoId);
    if (n !== null) return n;
    await fbDebugSave(`${tag}-mobile`, mobile.html);
  }

  const watch = await fbGet(`https://www.facebook.com/watch/?v=${videoId}`, cookie).catch(() => null);
  if (watch && !fbIsWalled(watch.html)) {
    const n = fbCountNear(watch.html, videoId);
    if (n !== null) return n;
  }

  const ownerId = fbOwnerIdFor(page.html, videoId);
  let tilesSeen = 0;
  if (ownerId) {
    const reels = await fbGet(`https://www.facebook.com/profile.php?id=${ownerId}&sk=reels_tab`, cookie).catch(() => null);
    if (reels && !fbIsWalled(reels.html)) {
      const counts = fbReelsTabCounts(reels.html);
      const n = counts.get(videoId);
      if (n !== undefined) return n;
      tilesSeen = counts.size;
      if (tilesSeen === 0) await fbDebugSave(`${tag}-reels-tab`, reels.html);
    }
  }

  if (tilesSeen === 0) {
    await fbDebugSave(`${tag}-page`, page.html);
    if (watch) await fbDebugSave(`${tag}-watch`, watch.html);
  }
  throw new Error(
    tilesSeen > 0
      ? `Facebook only shows view counts for a creator's ${tilesSeen} most recent reels, and this reel is older. Enter the views manually.`
      : `no view count on reel page, watch page${ownerId ? " or creator's reels tab" : ""} (video ${videoId})`,
  );
}

// ── Public API ──────────────────────────────────────────────────────────────

export async function fetchVideoViews(videoLink: string): Promise<FetchViewsResult> {
  const parsed = parseVideoLink(videoLink);
  if (!parsed) throw new ViewFetchError("Unsupported link. Only Instagram, YouTube and Facebook videos can be fetched.");

  let result: { views: number; source: string } | null = null;

  if (parsed.platform === "YOUTUBE") {
    result = await runStrategies([
      { name: "youtube-data-api", run: () => ytDataApi(parsed.id) },
      { name: "youtube-innertube", run: () => ytInnertube(parsed.id) },
      { name: "youtube-watch-page", run: () => ytWatchPage(parsed.id) },
    ]);
  } else if (parsed.platform === "INSTAGRAM") {
    result = await runStrategies([
      { name: "instagram-app-api (session)", run: () => igAppApiWithSession(parsed.id) },
      { name: "instagram-graphql", run: () => igGraphql(parsed.id) },
      { name: "instagram-embed", run: () => igEmbed(parsed.id) },
    ]);
  } else {
    const fbCookie = await getSetting("FACEBOOK_COOKIE");
    result = await runStrategies([
      ...(fbCookie ? [{ name: "facebook (logged in)", run: () => fbFetchViews(videoLink, fbCookie) }] : []),
      { name: "facebook (logged out)", run: () => fbFetchViews(videoLink) },
    ]);
  }

  if (!result) {
    const hint =
      parsed.platform === "YOUTUBE"
        ? "The video may be private or removed."
        : `${parsed.platform === "INSTAGRAM" ? "Instagram" : "Facebook"} blocked the request or the post is private. Try again in a few minutes, or enter the views manually.` +
          " Adding a session in Admin > Settings makes this more reliable.";
    throw new ViewFetchError(`Couldn't fetch views. ${hint}`);
  }

  return { platform: parsed.platform, ...result };
}
