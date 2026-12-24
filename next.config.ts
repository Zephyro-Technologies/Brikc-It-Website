import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  experimental: {
    // On by default since 16.3. Workers Builds restores .next/cache only in
    // part, and a Turbopack cache missing one file fails the whole build
    // ("Failed to restore meta for task TaskId 1"), so every build starts cold.
    turbopackFileSystemCacheForBuild: false,
  },
  async redirects() {
    return [
      // The sale ended on 30 November 2026, but its link is still out on
      // Instagram. A config redirect rather than a page like /frames: it keeps
      // the query string, so an ad's fbclid survives the hop. Temporary, because
      // browsers remember a permanent one and the next sale may want the address.
      { source: "/blessed-friday", destination: "/shop", permanent: false },
    ]
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
    ],
  },
}

export default nextConfig
