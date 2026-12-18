import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // per provare il dev server dal telefono sulla rete di casa (http://192.168.x.y:3000)
  allowedDevOrigins: ["192.168.*.*"],
  async headers() {
    return [
      {
        // il service worker deve aggiornarsi subito a ogni deploy
        source: "/sw.js",
        headers: [{ key: "Cache-Control", value: "no-cache, no-store, must-revalidate" }],
      },
      {
        // i dataset statici cambiano solo con un nuovo deploy
        source: "/data/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
      {
        // tessere della Carta dei boschi: come i dataset
        source: "/tiles/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
