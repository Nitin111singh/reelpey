import type { NextConfig } from "next";

/**
 * Remote hosts we render campaign imagery from. Campaign images are uploaded to
 * Cloudflare R2 and served from R2_PUBLIC_URL, so that origin has to be allowed
 * before <Image> will optimize them.
 */
const r2Host = (() => {
  try {
    return process.env.R2_PUBLIC_URL
      ? new URL(process.env.R2_PUBLIC_URL).hostname
      : null;
  } catch {
    return null;
  }
})();

const nextConfig: NextConfig = {
  poweredByHeader: false,

  // Dev only: let phones/tablets on the local Wi-Fi load the dev server's JS
  // and hot-reload connection (e.g. http://192.168.1.13:3000). Next.js blocks
  // these for non-localhost origins by default, which leaves the page
  // un-hydrated: it renders, but buttons and login don't work. No effect on
  // production builds.
  allowedDevOrigins: ["192.168.1.13", "192.168.*.*", "10.*.*.*"],

  // Used only by the admin Excel export route; load it from node_modules at
  // runtime instead of bundling it.
  serverExternalPackages: ["exceljs"],

  images: {
    // AVIF first, WebP fallback — both are far smaller than the source PNG/JPEG.
    formats: ["image/avif", "image/webp"],
    // Our largest rendered image is the campaign hero (max ~1024px wide), so we
    // don't need to keep generating 2048/3840 variants nobody requests.
    deviceSizes: [360, 414, 640, 750, 828, 1080, 1200, 1920],
    imageSizes: [16, 32, 48, 64, 96, 128, 256],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: r2Host
      ? [{ protocol: "https", hostname: r2Host }]
      : [{ protocol: "https", hostname: "**.r2.dev" }],
  },

  experimental: {
    // Rewrites `import { X } from "lucide-react"` into per-icon deep imports so
    // a page that uses 4 icons doesn't pull the whole icon set into its chunk.
    optimizePackageImports: ["lucide-react"],
  },

  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // Browsers only talk to the site over HTTPS for 2 years.
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          // Conservative CSP: blocks plugins, <base> hijacking, form posts to
          // other sites and framing by other origins, without restricting
          // scripts/styles (which would need nonces for Next.js inline code).
          {
            key: "Content-Security-Policy",
            value: "object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
          },
        ],
      },
      // No custom Cache-Control for /_next/static: Next.js already serves it
      // as "public, max-age=31536000, immutable" in production, and forcing
      // that in dev makes browsers (especially phones) keep stale JS chunks.
    ];
  },
};

export default nextConfig;
