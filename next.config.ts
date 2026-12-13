import type { NextConfig } from "next";

// ANDOZA MVP: classic dynamic rendering (no Cache Components) because every
// app page reads the signed-in user from a cookie and the local JSON database.
const nextConfig: NextConfig = {
  cacheComponents: false,
  experimental: {
    serverActions: { bodySizeLimit: "12mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
