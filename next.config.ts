import type { NextConfig } from "next";

const localBackendUrl = !process.env.VERCEL
  ? process.env.BACKEND_INTERNAL_URL?.trim() ||
    `http://127.0.0.1:${process.env.EXPRESS_PORT || 5000}`
  : "";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    if (!localBackendUrl) {
      return [];
    }
    return [
      {
        source: "/api/v1/:path*",
        destination: `${localBackendUrl}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
