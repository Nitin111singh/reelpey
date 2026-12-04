import { randomInt } from "crypto";

/**
 * Public usernames (handles). Pure helpers with no DB access, so the one-time
 * backfill script can share them with the app.
 *
 * Handles are stored lowercase, so the unique index on users.username is
 * effectively case-insensitive.
 */

export const MAX_USERNAME_CHANGES = 2;
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;

const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
const RANDOM_LEN = 6; // 36^6 ≈ 2.2 billion combinations

const RESERVED = new Set([
  "admin", "administrator", "root", "system", "support", "help", "staff",
  "moderator", "mod", "official", "clipster", "reelpey", "reelpe", "team",
  "security", "billing", "payments", "api", "null", "undefined", "anonymous",
]);

/** Random default handle, e.g. "creator_x7k2m9". */
export function generateUsername(): string {
  let s = "creator_";
  for (let i = 0; i < RANDOM_LEN; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return s;
}

export function normalizeUsername(input: string): string {
  return input.trim().replace(/^@+/, "").toLowerCase();
}

/**
 * Returns an error message, or null when the (already normalized) name is valid.
 * Rules: 3–20 chars, a–z 0–9 . _ only, starts and ends with a letter/number,
 * no repeated separators, not reserved. "@" can never pass, so an email can
 * never become a public name.
 */
export function validateUsername(name: string): string | null {
  if (name.length < USERNAME_MIN || name.length > USERNAME_MAX) {
    return `Username must be ${USERNAME_MIN}–${USERNAME_MAX} characters.`;
  }
  if (!/^[a-z0-9._]+$/.test(name)) {
    return "Use only lowercase letters, numbers, dots and underscores.";
  }
  if (!/^[a-z0-9].*[a-z0-9]$/.test(name)) {
    return "Username must start and end with a letter or number.";
  }
  if (/[._]{2}/.test(name)) {
    return "Dots and underscores can't be next to each other.";
  }
  if (RESERVED.has(name.replace(/[._]/g, ""))) {
    return "That username is reserved.";
  }
  return null;
}

/** True for values that must never be shown publicly (missing, or a leftover email). */
export function isUnsafePublicName(name: string | null | undefined): boolean {
  return !name || name.includes("@");
}
