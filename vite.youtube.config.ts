import { fileURLToPath } from "node:url";
import { resolve } from "node:path";
import { defineConfig } from "vite";

const root = fileURLToPath(new URL(".", import.meta.url));

export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: false,
    minify: true,
    rollupOptions: {
      input: resolve(root, "src/platforms/youtube/content-entry.ts"),
      output: {
        format: "iife",
        inlineDynamicImports: true,
        entryFileNames: "assets/youtube.js"
      }
    }
  }
});
