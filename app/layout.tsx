import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import dynamic from "next/dynamic";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
  // Only the weights the design actually uses — each extra weight is another
  // font file the browser may fetch.
  weight: ["400", "500", "600", "700", "800"],
  // Metric-matched fallback so text doesn't reflow when Inter swaps in (CLS).
  adjustFontFallback: true,
});

/**
 * The contact widget is fixed chrome in the bottom corner — it is never the LCP
 * element and nobody taps it in the first second. Loading it separately keeps
 * its JS (and its two icon components) off the critical path.
 */
const ContactWidget = dynamic(() => import("@/components/ContactWidget"));

const SITE_URL = process.env.APP_URL ?? "https://reelpey.com";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  // Stop mobile Safari (and some Android browsers) from rewriting numbers,
  // dates and emails into links before React hydrates. That rewrite changes
  // the HTML and causes hydration errors on phones only.
  formatDetection: { telephone: false, date: false, email: false, address: false },
  title: {
    default: "Reelpey | Performance-Based Creator Marketing Platform",
    template: "%s | Reelpey",
  },
  description:
    "Turn your short-form videos into real earnings. Join 60K+ creators, explore campaigns from 200+ brands, and get paid for every verified view.",
  applicationName: "Reelpey",
  keywords: [
    "creator marketing",
    "UGC platform",
    "earn from content",
    "brand campaigns",
    "short form video",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    title: "Reelpey | Performance-Based Creator Marketing Platform",
    description:
      "Turn your short-form videos into real earnings. Join 60K+ creators and explore campaigns from 200+ brands.",
    url: "/",
    siteName: "Reelpey",
    type: "website",
    locale: "en_IN",
  },
  twitter: {
    card: "summary_large_image",
    title: "Reelpey | Performance-Based Creator Marketing Platform",
    description:
      "Get paid for every verified view your short-form content generates.",
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Allow pinch-zoom — don't trap users at scale 1 (accessibility).
  maximumScale: 5,
  // Let the page paint under the iPhone notch / home indicator so our own
  // safe-area padding controls the spacing.
  viewportFit: "cover",
  themeColor: "#06050e",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // suppressHydrationWarning: browsers (e.g. Chrome on iOS adds
    // __gcrremoteframetoken) tag <html> before React hydrates. Attributes of
    // this element only; mismatches deeper in the tree are still reported.
    <html lang="en" className="dark" suppressHydrationWarning>
      {/*
        Browser extensions (password managers, Grammarly, dark-mode tools)
        inject attributes into <body> before React hydrates, which React then
        reports as a hydration mismatch. This suppresses that warning for this
        element's attributes only — mismatches anywhere inside the tree are
        still reported normally.
      */}
      <body
        className={`${inter.variable} antialiased`}
        suppressHydrationWarning
      >
        <AuthProvider>
          {children}
          <ContactWidget />
        </AuthProvider>
        <Analytics />
      </body>
    </html>
  );
}
