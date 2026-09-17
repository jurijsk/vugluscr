import { resolve } from "node:path";
import { defineConfig } from "vite";

/**
 * The public demo: the same rig `npm run dev` serves, built as a static site
 * for GitHub Pages. It builds from `src/` rather than `dist/`, so what the page
 * shows is the working tree, not the last publish.
 *
 * Output goes to `demo-dist/` and never `dist/` — that one is the package, and
 * a stray demo page inside it would be published to npm.
 */
export default defineConfig({
  base: "/vugluscr/",
  resolve: {
    alias: [{ find: "vugluscr", replacement: resolve(__dirname, "src/index.ts") }],
  },
  build: {
    outDir: "demo-dist",
    emptyOutDir: true,
  },
});
