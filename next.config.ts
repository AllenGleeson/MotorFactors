import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Parts CSVs are capped at 1 MB (lib/parts-csv.ts). The rows are sent to the
    // server as JSON, which is a bit bigger than the file, so allow some room
    // over the default 1 MB limit.
    serverActions: { bodySizeLimit: "2mb" },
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
