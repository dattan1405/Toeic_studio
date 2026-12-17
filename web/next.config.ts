import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  experimental: {
    staleTimes: {
      dynamic: 300,
      static: 600,
    },
    optimizePackageImports: ["lucide-react"],
  },
};

export default nextConfig;
