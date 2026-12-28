import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  build: {
    // @devin/ds-kit ships as a single pre-bundled ~1.4 MB ESM file that Rollup cannot split further.
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!/node_modules/.test(id)) return;
          if (/@devin[/\\]ds-kit/.test(id)) return "ds-kit";
          if (/[/\\](react|react-dom|scheduler)[/\\]/.test(id)) return "react-vendor";
        },
      },
    },
  },
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
    css: true,
  },
});
