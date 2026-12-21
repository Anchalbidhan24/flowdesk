import type { NextConfig } from "next";

const configuredBackendUrl = process.env.BACKEND_INTERNAL_URL?.trim();
const defaultLocalBackend = !process.env.VERCEL
  ? `http://127.0.0.1:${process.env.EXPRESS_PORT || 5000}`
  : "";
const EXPRESS_BACKEND_URL = configuredBackendUrl || defaultLocalBackend;

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
  },
  async rewrites() {
    if (!EXPRESS_BACKEND_URL) {
      return [];
    }
    return [
      {
        source: "/api/v1/:path*",
        destination: `${EXPRESS_BACKEND_URL}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
