import { readFileSync, existsSync } from "node:fs";

// Legacy URL redirects: edit data/legacy-redirects.csv (old,new). Applied at the edge as 301s.
function legacyRedirects() {
  const file = new URL("./data/legacy-redirects.csv", import.meta.url);
  if (!existsSync(file)) return [];
  const seen = new Set();
  return readFileSync(file, "utf8")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith("#") && !l.toLowerCase().startsWith("old,"))
    .map((l) => l.split(",").map((s) => s.trim()))
    .filter(([from, to]) => from?.startsWith("/") && to && !seen.has(from) && seen.add(from))
    .map(([source, destination]) => ({ source, destination, permanent: true }));
}

const extraHosts = (process.env.NEXT_PUBLIC_IMAGE_HOSTS || "").split(",").map((s) => s.trim()).filter(Boolean);

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  compress: true,
  images: {
    formats: ["image/avif", "image/webp"],
    deviceSizes: [360, 480, 640, 828, 1080, 1440, 1920],
    minimumCacheTTL: 60 * 60 * 24 * 30,
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com" },
      ...extraHosts.map((hostname) => ({ protocol: "https", hostname })),
    ],
  },
  async redirects() {
    return legacyRedirects();
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/admin/:path*", headers: [{ key: "Cache-Control", value: "no-store" }, { key: "X-Robots-Tag", value: "noindex" }] },
      { source: "/quote/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] },
    ];
  },
};

export default nextConfig;
