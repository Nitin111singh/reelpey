import Navbar from "@/components/Navbar";
import Hero from "@/components/Hero";
import CreatorStats from "@/components/CreatorStats";
import HowItWorks from "@/components/HowItWorks";
import BrandsSection from "@/components/BrandsSection";
import CampaignRequestSection from "@/components/CampaignRequestSection";
import Footer from "@/components/Footer";
import LiveCampaigns from "@/components/LiveCampaigns";
import { getFeaturedCampaigns } from "@/lib/featured-campaign";

/**
 * Rebuilt at most once an hour rather than on every request: the campaign list
 * changes rarely, so the page is still served from the cache like a static one,
 * and a new campaign shows up within the hour without a deploy.
 */
export const revalidate = 3600;

export default async function Home() {
  const campaigns = await getFeaturedCampaigns(8);

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-brand focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to content
      </a>

      <Navbar />

      <main id="main">
        <Hero />
        <LiveCampaigns campaigns={campaigns} />
        <CreatorStats />
        <HowItWorks />
        <BrandsSection />
        <CampaignRequestSection />
      </main>

      <Footer />
    </>
  );
}
