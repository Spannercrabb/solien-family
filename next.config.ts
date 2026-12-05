import type { NextConfig } from "next";

// English is served at the site root (solien.me/, solien.me/contribute);
// translations live under /tpi, /ho and /id (/id is hidden from the bar, see locales.ts). Internally every page sits under
// app/(site)/[lang], so the root paths are rewritten to /en and the /en paths
// are redirected away to keep one public address per page.
const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  async redirects() {
    return [
      { source: "/en", destination: "/", permanent: true },
      { source: "/en/:path*", destination: "/:path*", permanent: true },
      { source: "/index.html", destination: "/", permanent: true },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: [
        { source: "/", destination: "/en" },
        { source: "/contribute", destination: "/en/contribute" },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    const supabase = process.env.SUPABASE_URL ? new URL(process.env.SUPABASE_URL).origin : "";
    const strict = [
      "default-src 'self'", "script-src 'self'", "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:", "font-src 'self'", "connect-src 'self'",
      "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
    ].join("; ");
    // React pages need Next's inline bootstrap scripts; the form also loads Turnstile,
    // and the admin shows photos through Supabase signed URLs.
    const app = [
      "default-src 'self'", "script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com",
      "style-src 'self' 'unsafe-inline'", `img-src 'self' data: blob: ${supabase}`.trim(), "font-src 'self'",
      "connect-src 'self' https://challenges.cloudflare.com", "frame-src https://challenges.cloudflare.com",
      "frame-ancestors 'none'", "base-uri 'self'", "form-action 'self'", "object-src 'none'",
    ].join("; ");
    return [
      { source: "/:path*", headers: [{ key: "Content-Security-Policy", value: strict }] },
      { source: "/contribute", headers: [{ key: "Content-Security-Policy", value: app }] },
      { source: "/:lang(tpi|ho|id)/contribute", headers: [{ key: "Content-Security-Policy", value: app }] },
      { source: "/admin/:path*", headers: [{ key: "Content-Security-Policy", value: app }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/admin", headers: [{ key: "Content-Security-Policy", value: app }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
        ],
      },
    ];
  },
};

export default nextConfig;
