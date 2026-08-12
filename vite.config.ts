import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Relative base so GitHub Pages / Netlify drop-in hosting works from any path
  base: "./",
});
