import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // Only used with VITE_LIVE=1, next to `npm run live`.
    proxy: { "/api": "http://localhost:5050" },
  },
});
