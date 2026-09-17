import type { Metadata } from "next";
import { CONTACT_EMAIL } from "@/config/contact";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms that govern use of Reelpey.",
  // Not indexable until the real terms replace this placeholder.
  robots: { index: false, follow: true },
};

/**
 * PLACEHOLDER.
 *
 * The signup and login pages have always linked to /terms, but the route didn't
 * exist, so those links 404'd. This gives them somewhere real to land. Replace
 * the body below with the reviewed terms before launch.
 */
export default function TermsPage() {
  return (
    <article className="max-w-2xl">
      <h1 className="text-3xl font-extrabold text-white sm:text-4xl">
        Terms of Service
      </h1>

      <div className="mt-6 rounded-xl border border-warning/25 bg-warning/10 px-4 py-3 text-sm text-warning">
        These terms are being finalised and are not yet the published version.
      </div>

      <p className="mt-6 leading-relaxed text-text-secondary">
        Reelpey connects creators with brand campaigns. Creators submit their own
        original short-form content to campaigns and are paid for verified views,
        subject to each campaign&apos;s stated rate, per-post cap and submission
        limit. Submissions are reviewed before approval, and content that
        misrepresents a brand or uses inauthentic engagement may be rejected.
      </p>

      <p className="mt-4 leading-relaxed text-text-secondary">
        For questions about these terms, contact us at{" "}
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
