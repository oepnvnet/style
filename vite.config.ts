import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

// Die Seite unter / zeigt alle Bausteine. `npm run build` legt sie nach dist/.
export default defineConfig(({ mode }) => ({
  plugins: [svelte()],
  base: "./",
  resolve: mode === "test" ? { conditions: ["browser"] } : {},
  test: {
    environment: "jsdom",
    pool: "threads",
    include: ["src/**/*.test.ts"],
  },
}));
