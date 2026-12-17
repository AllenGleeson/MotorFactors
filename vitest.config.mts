import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests for the app's logic (CSV checks, uploads, price levels). They run in
// Node, not a browser: lib/demo-db.ts falls back to the starting data when there's
// no localStorage, so each test can reset it and start clean.
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL(".", import.meta.url)) }, // same as "@/*" in tsconfig.json
  },
  test: {
    include: ["tests/**/*.test.ts"],
  },
});
