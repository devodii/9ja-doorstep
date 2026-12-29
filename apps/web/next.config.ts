import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@9ja-doorstep/shared-ui"],
  devIndicators: false,
  agentRules: false,
  experimental: { agentUpgrade: false },
};

export default nextConfig;
