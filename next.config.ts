import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["@electric-sql/pglite"],
  // The round Next.js badge sat on top of the Settings button. Errors still show.
  devIndicators: false,
};

export default nextConfig;
