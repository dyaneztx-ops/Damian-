import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "images.unsplash.com" }],
    formats: ["image/avif", "image/webp"],
    // Local placeholder/fallback art is SVG.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  poweredByHeader: false,
  // Neighborhood pages outside the service area were removed; send old links to the list.
  async redirects() {
    return ["katy", "pearland", "league-city", "sugar-land", "missouri-city", "river-oaks"].map((slug) => ({
      source: `/neighborhoods/${slug}`,
      destination: "/neighborhoods",
      permanent: true,
    }));
  },
};

export default nextConfig;
