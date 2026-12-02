import "server-only";
import crypto from "crypto";
import prisma from "@/lib/prisma";

/**
 * Admin-editable secrets used by the view fetcher, stored encrypted
 * (AES-256-GCM, key derived from JWT_SECRET) in the app_settings table.
 * A value saved in the admin panel takes precedence over the env variable
 * of the same name.
 */

export const SETTING_KEYS = ["INSTAGRAM_SESSIONID", "YOUTUBE_API_KEY", "FACEBOOK_COOKIE"] as const;
export type SettingKey = (typeof SETTING_KEYS)[number];

const CACHE_TTL_MS = 60_000;
const cache = new Map<SettingKey, { value: string | null; at: number }>();

function encryptionKey(): Buffer {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error("JWT_SECRET is not set");
  return crypto.createHash("sha256").update(`${secret}:app-settings:v1`).digest();
}

function encrypt(plain: string): string {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const enc = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `v1:${iv.toString("base64")}:${tag.toString("base64")}:${enc.toString("base64")}`;
}

function decrypt(stored: string): string | null {
  try {
    const [v, iv, tag, data] = stored.split(":");
    if (v !== "v1") return null;
    const decipher = crypto.createDecipheriv("aes-256-gcm", encryptionKey(), Buffer.from(iv, "base64"));
    decipher.setAuthTag(Buffer.from(tag, "base64"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64")), decipher.final()]).toString("utf8");
  } catch {
    // JWT_SECRET changed or value corrupted — treat as unset.
    return null;
  }
}

async function getStored(key: SettingKey): Promise<{ value: string | null; updatedAt: Date | null }> {
  const row = await prisma.appSetting.findUnique({ where: { key } });
  return { value: row ? decrypt(row.value) : null, updatedAt: row?.updatedAt ?? null };
}

/** Value from the admin panel, else the env variable, else null. Cached 60s. */
export async function getSetting(key: SettingKey): Promise<string | null> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;
  let value: string | null = null;
  try {
    value = (await getStored(key)).value;
  } catch (err) {
    console.warn(`[app-settings] failed to read ${key}:`, err instanceof Error ? err.message : err);
  }
  value = value?.trim() || process.env[key]?.trim() || null;
  cache.set(key, { value, at: Date.now() });
  return value;
}

export async function setSetting(key: SettingKey, value: string | null): Promise<void> {
  const v = value?.trim();
  if (v) {
    const enc = encrypt(v);
    await prisma.appSetting.upsert({ where: { key }, create: { key, value: enc }, update: { value: enc } });
  } else {
    await prisma.appSetting.deleteMany({ where: { key } });
  }
  cache.delete(key);
}

function mask(v: string): string {
  if (v.length <= 8) return "••••";
  return `${v.slice(0, 4)}••••${v.slice(-4)}`;
}

export interface SettingStatus {
  key: SettingKey;
  /** "admin" = saved in the panel, "env" = from environment, null = not set. */
  source: "admin" | "env" | null;
  masked: string | null;
  updatedAt: string | null;
}

/** Safe-to-display status for the admin page (never returns raw secrets). */
export async function getSettingsStatus(): Promise<SettingStatus[]> {
  return Promise.all(
    SETTING_KEYS.map(async (key) => {
      const stored = await getStored(key);
      const env = process.env[key]?.trim();
      if (stored.value) {
        return { key, source: "admin" as const, masked: mask(stored.value), updatedAt: stored.updatedAt?.toISOString() ?? null };
      }
      if (env) return { key, source: "env" as const, masked: mask(env), updatedAt: null };
      return { key, source: null, masked: null, updatedAt: null };
    }),
  );
}
