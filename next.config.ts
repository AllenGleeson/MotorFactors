import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Build a static site (HTML, CSS and JavaScript files in `out/`) for GitHub Pages,
  // which can't run a server. Cache Components and Partial Prefetching don't work
  // with static export, so they're left off.
  output: "export",
  // GitHub Pages serves the site under /<repo-name>/. The deploy workflow sets this
  // (.github/workflows/deploy.yml); locally it's empty, so the site is at /.
  basePath: process.env.PAGES_BASE_PATH || "",
  // /staff/products/ → staff/products/index.html, which GitHub Pages serves directly.
  trailingSlash: true,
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
