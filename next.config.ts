import type { NextConfig } from "next";

// ANDOZA — static export for GitHub Pages.
// The whole app runs in the browser (data in localStorage), so there is no server.
// PAGES_BASE_PATH is "/andoza" in the GitHub Actions build and empty locally.
const basePath = process.env.PAGES_BASE_PATH ?? "";

const nextConfig: NextConfig = {
  output: "export",
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
  cacheComponents: false,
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
