import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  ...(process.env.LOCAL_WORKSPACE === "1"
    ? { distDir: ".next-local", devIndicators: false as const }
    : { output: "standalone" as const }),
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
    ];
  },
};

export default nextConfig;
