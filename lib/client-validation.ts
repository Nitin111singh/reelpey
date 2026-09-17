/**
 * Client-side form validation — deliberately dependency-free.
 *
 * WHY THIS EXISTS
 * ---------------
 * The zod schemas in `types/*.ts` are the authoritative validators: every API
 * route re-validates its payload with them, so nothing here is a security
 * boundary. But importing those schemas from a *client* component drags the
 * whole zod runtime (~265 KB uncompressed) into the browser bundle of every
 * page that has a form — including the marketing homepage.
 *
 * These helpers mirror the same rules and the exact same messages so the user
 * experience is unchanged, at roughly 1 KB.
 *
 * KEEPING THEM IN SYNC
 * --------------------
 * If you change a rule or a message in `types/auth.ts` or
 * `types/campaign-request.ts`, change it here too. Each validator below names
 * the schema it mirrors.
 */

export type FieldErrors<T extends string = string> = Partial<Record<T, string>>;

/** Mirrors zod's `.email()` acceptance closely enough for a UI hint. */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/* ── Reusable field rules ──────────────────────────────────────────────── */

function email(value: string, message = "Invalid email address") {
  if (!EMAIL_RE.test(value.trim())) return message;
  if (value.length > 255) return "Email must be at most 255 characters";
  return undefined;
}

/** Mirrors the shared password rules in `signupSchema` / `resetPasswordSchema`. */
function password(value: string) {
  if (value.length < 8) return "Password must be at least 8 characters";
  if (!/[A-Z]/.test(value))
    return "Password must contain at least one uppercase letter";
  if (!/[a-z]/.test(value))
    return "Password must contain at least one lowercase letter";
  if (!/[0-9]/.test(value)) return "Password must contain at least one number";
  return undefined;
}

function length(
  value: string,
  min: number,
  max: number,
  label: string
): string | undefined {
  if (value.length < min) return `${label} must be at least ${min} characters`;
  if (value.length > max) return `${label} must be at most ${max} characters`;
  return undefined;
}

/* ── Auth forms (mirrors types/auth.ts) ────────────────────────────────── */

export type LoginFields = "email" | "password";

export function validateLogin(form: {
  email: string;
  password: string;
}): FieldErrors<LoginFields> {
  const errors: FieldErrors<LoginFields> = {};
  const e = email(form.email);
  if (e) errors.email = e;
  if (!form.password) errors.password = "Password is required";
  return errors;
}

export type SignupFields = "email" | "password";

export function validateSignup(form: {
  email: string;
  password: string;
}): FieldErrors<SignupFields> {
  const errors: FieldErrors<SignupFields> = {};
  const e = email(form.email);
  if (e) errors.email = e;
  const p = password(form.password);
  if (p) errors.password = p;
  return errors;
}

/** Mirrors `forgotPasswordSchema` / `resendVerificationSchema`. */
export function validateEmailOnly(value: string): string | undefined {
  return email(value);
}

/** Mirrors the `password` field of `resetPasswordSchema`. */
export function validatePassword(value: string): string | undefined {
  return password(value);
}

/** Mirrors `updatePhoneSchema` — empty is allowed (clears the field). */
export function validatePhone(value: string): string | undefined {
  if (!value) return undefined;
  if (value.length < 10) return "Phone number must be at least 10 digits";
  if (value.length > 15) return "Phone number is too long";
  if (!/^\+?[0-9]+$/.test(value))
    return "Phone number can only contain digits and an optional + prefix";
  return undefined;
}

/** Mirrors the `upiId` field in `types/auth.ts` — empty is allowed. */
export function validateUpi(value: string): string | undefined {
  if (!value) return undefined;
  if (!/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(value))
    return "Enter a valid UPI ID (e.g. name@bank)";
  return undefined;
}

/* ── Campaign request form (mirrors types/campaign-request.ts) ──────────── */

export type CampaignRequestFields =
  | "fullName"
  | "email"
  | "phoneNumber"
  | "title"
  | "campaignGoals";

export function validateCampaignRequest(form: {
  fullName: string;
  email: string;
  phoneNumber: string;
  title: string;
  campaignGoals: string;
}): FieldErrors<CampaignRequestFields> {
  const errors: FieldErrors<CampaignRequestFields> = {};

  const name = length(form.fullName, 2, 100, "Full name");
  if (name) errors.fullName = name;

  const e = email(form.email, "Please enter a valid email address");
  if (e) errors.email = e;

  if (form.phoneNumber && form.phoneNumber.length > 20)
    errors.phoneNumber = "Phone number must be at most 20 characters";

  const title = length(form.title, 3, 150, "Title");
  if (title) errors.title = title;

  const goals = length(form.campaignGoals, 10, 2000, "Campaign goals");
  if (goals) errors.campaignGoals = goals;

  return errors;
}

/** True when a validator returned no errors. */
export function isValid(errors: FieldErrors): boolean {
  return Object.keys(errors).length === 0;
}
