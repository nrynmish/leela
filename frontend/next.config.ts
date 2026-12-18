import type { NextConfig } from "next";

// The browser only ever talks to this app's own origin. Requests to
// /api/* are forwarded to the FastAPI server, so the httpOnly refresh
// cookie is first-party and works even where third-party cookies are
// blocked.
const API_URL = process.env.API_URL ?? "http://127.0.0.1:8000";

const nextConfig: NextConfig = {
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${API_URL}/:path*`,
      },
    ];
  },
};

export default nextConfig;
