import { resolve } from "node:path";
import { defineConfig } from "vite";
import dts from "vite-plugin-dts";

/**
 * Bundler build: ESM + UMD, JavaScript only. No CSS enters this graph —
 * structural rules are injected by the library at runtime, and `theme.css`
 * ships as source for a consumer to import if it wants the stock look.
 */
export default defineConfig({
  plugins: [dts({ include: ["src"], insertTypesEntry: true })],
  resolve: {
    alias: [{ find: "vugluscr", replacement: resolve(__dirname, "src/index.ts") }],
  },
  build: {
    minify: false,
    lib: {
      entry: resolve(__dirname, "src/index.ts"),
      name: "Vugluscr",
      fileName: "index",
      formats: ["es", "umd"],
    },
  },
});
