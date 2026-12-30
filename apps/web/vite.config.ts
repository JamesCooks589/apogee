import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig(({ isSsrBuild }) => ({
  plugins: [react()],
  worker: { format: "es" },
  build: isSsrBuild
    ? // Story pages rendered to HTML by scripts/prerender.mjs, then thrown away.
      { outDir: "dist-ssr" }
    : {
        // Lists which styles and scripts each story needs, for scripts/prerender.mjs.
        manifest: true,
        rolldownOptions: {
          input: { main: "index.html", story: "story.html", hangar: "hangar.html" },
        },
      },
}));
