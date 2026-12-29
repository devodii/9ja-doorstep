import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@9ja-doorstep/shared-ui"],
  devIndicators: false,
  images: { remotePatterns: [{ protocol: "https", hostname: "*.ufs.sh" }] },
  agentRules: false,
  experimental: { agentUpgrade: false, serverActions: { bodySizeLimit: "5mb" } },
};

export default nextConfig;
