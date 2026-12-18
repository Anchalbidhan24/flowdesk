import type { NextConfig } from "next";

const EXPRESS_BACKEND_URL =
  process.env.BACKEND_INTERNAL_URL ||
  `http://127.0.0.1:${process.env.EXPRESS_PORT || 5000}`;

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["node:sqlite"],
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${EXPRESS_BACKEND_URL}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
