import CampaignRequestForm from "@/components/CampaignRequestForm";

const STEPS = [
  {
    title: "Send your brief",
    desc: "One minute of detail is enough for us to understand what you need.",
  },
  {
    title: "Get onboarded",
    desc: "We review it and come back with rates, creators and a launch date.",
  },
  {
    title: "Go live",
    desc: "Your campaign starts, and you only pay for verified results.",
  },
] as const;

export default function CampaignRequestSection() {
  return (
    <section
      id="campaign-request"
      className="border-t border-line py-20 sm:py-28"
    >
      <div className="container-page">
        <div className="grid grid-cols-1 items-start gap-12 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-20">
          {/* Left: the pitch. */}
          <div className="lg:sticky lg:top-28">
            <p className="eyebrow">Get started</p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Start your first campaign within hours
            </h2>
            <p className="mt-4 max-w-md text-base leading-relaxed text-text-secondary">
              Tell us what you&apos;re promoting and we&apos;ll match you with
              creators in your niche.
            </p>

            <ol className="mt-10 space-y-6 border-l border-line pl-6">
              {STEPS.map(({ title, desc }, index) => (
                <li key={title} className="relative">
                  {/* Marker sits on the rule, replacing a gradient number chip. */}
                  <span
                    aria-hidden="true"
                    className="absolute -left-[26px] top-1.5 h-2.5 w-2.5 rounded-full border-2 border-surface-0 bg-brand"
                  />
                  <h3 className="text-[15px] font-semibold text-white">
                    <span className="mr-2 tabular-nums text-text-tertiary">
                      {index + 1}.
                    </span>
                    {title}
                  </h3>
                  <p className="mt-1 max-w-sm text-sm leading-relaxed text-text-secondary">
                    {desc}
                  </p>
                </li>
              ))}
            </ol>
          </div>

          {/* Right: the form. */}
          <div className="card p-6 sm:p-8">
            <CampaignRequestForm />
          </div>
        </div>
      </div>
    </section>
  );
}
