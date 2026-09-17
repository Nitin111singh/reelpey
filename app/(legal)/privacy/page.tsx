import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/config/contact";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "How Reelpey handles your data.",
  // Not indexable until the real policy replaces this placeholder.
  robots: { index: false, follow: true },
};

/**
 * PLACEHOLDER.
 *
 * The signup and login pages have always linked to /privacy, but the route
 * didn't exist, so those links 404'd. This gives them somewhere real to land.
 * Replace the body below with the reviewed policy before launch.
 */
export default function PrivacyPage() {
  return (
    <article className="prose-invert max-w-2xl">
      <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
        Privacy Policy
      </h1>

      <div className="mt-6 rounded-xl border border-warning/25 bg-warning/10 px-4 py-3 text-sm text-warning">
        This policy is being finalised and is not yet the published version.
      </div>

      <p className="mt-6 leading-relaxed text-text-secondary">
        Reelpey collects the account details you provide when you sign up (email
        address, and optionally a phone number and UPI ID), the social accounts
        you choose to connect, and the content links you submit to campaigns. We
        use that information to run campaigns, verify views, and pay you.
      </p>

      <p className="mt-4 leading-relaxed text-text-secondary">
        For questions about your data, or to request deletion of your account,
        contact us at{" "}
        <a
          href={`mailto:${CONTACT_EMAIL}`}
          className="text-brand-soft underline underline-offset-4 hover:text-white"
        >
          {CONTACT_EMAIL}
        </a>
        .
      </p>
    </article>
  );
}
