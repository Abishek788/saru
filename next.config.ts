import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Keep the development toolbar out of the product surface. It can show a
  // distracting “Rendering” badge while navigating between client routes.
  devIndicators: false,
};

export default nextConfig;
