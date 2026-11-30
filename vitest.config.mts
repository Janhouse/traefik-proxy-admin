import path from "node:path";
import { defineConfig } from "vitest/config";

// `.mts` so Vite's native config loader (the default from its next major) reads
// this as ESM; `__dirname` isn't available there.
const rootDir = import.meta.dirname;

export default defineConfig({
  resolve: {
    alias: {
      // App-style imports work in tests; `server-only` is a no-op outside Next.
      "server-only": path.resolve(rootDir, "test/stubs/server-only.ts"),
      "@": path.resolve(rootDir),
    },
  },
  test: {
    // node by default; component tests opt into jsdom per-file via
    // `// @vitest-environment jsdom`.
    environment: "node",
    include: ["test/**/*.test.ts", "test/**/*.test.tsx"],
  },
});
