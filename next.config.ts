import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Serve images straight from the CDN instead of Vercel Image Optimization.
  // This account's Hobby quota is shared with the hotel site, and the
  // portfolio's images are already small, so optimizing them isn't worth it.
  images: { unoptimized: true },
  async redirects() {
    return [
      // One canonical address: www → apex.
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.tekenateifranklyn.tech" }],
        destination: "https://tekenateifranklyn.tech/:path*",
        permanent: true,
      },
      // Old routes kept alive so existing links don't break.
      { source: "/portfolios", destination: "/work", permanent: true },
      { source: "/my-story", destination: "/journey", permanent: true },
      { source: "/blog/:path*", destination: "/", permanent: false },
    ];
  },
};

export default nextConfig;
