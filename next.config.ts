import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  pageExtensions: ["ts", "tsx", "md", "mdx"],
  // Keep the dev badge clear of the progress footer in the sidebar.
  devIndicators: { position: "bottom-right" },
  images: {
    unoptimized: true,
  },
};

export default nextConfig;
