import { copyFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";
import dts from "vite-plugin-dts";

/**
 * The declarations are rolled up into one self-contained `index.d.ts`, which is
 * what makes the `.d.cts` below a plain copy: a bundled file re-exports nothing
 * relative, so the same text is correct under both resolution modes. Copied
 * rather than generated twice because the content is identical — only the
 * extension tells TypeScript which module system is being resolved for.
 */
function emitCjsTypes(): Plugin {
  return {
    name: "vugluscr:cjs-types",
    closeBundle() {
      const dist = resolve(__dirname, "dist");
      copyFileSync(resolve(dist, "index.d.ts"), resolve(dist, "index.d.cts"));
    },
  };
}

/**
 * Bundler build: ESM + UMD, JavaScript only. No CSS enters this graph —
 * structural rules are injected by the library at runtime, and `theme.css`
 * ships as source for a consumer to import if it wants the stock look.
 */
export default defineConfig({
  plugins: [dts({ include: ["src"], rollupTypes: true }), emitCjsTypes()],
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
