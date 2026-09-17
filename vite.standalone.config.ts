import { resolve } from "node:path";
import { defineConfig } from "vite";
import cssInjectedByJsPlugin from "vite-plugin-css-injected-by-js";

/**
 * Vanilla build: one self-contained IIFE with the theme inlined, so a plain
 * page needs a single <script> and no stylesheet link. Writes alongside the
 * bundler build, so it must not clear the directory.
 */
export default defineConfig({
  plugins: [cssInjectedByJsPlugin()],
  build: {
    minify: false,
    emptyOutDir: false,
    cssCodeSplit: false,
    cssTarget: "esnext",
    lib: {
      entry: resolve(__dirname, "src/standalone.ts"),
      name: "Vugluscr",
      fileName: () => "vugluscr.standalone.js",
      formats: ["iife"],
    },
  },
});
