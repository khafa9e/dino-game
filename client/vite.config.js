import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// In dev, forward /api to the Express server so the browser only talks to one origin
// (same setup nginx gives us in Docker).
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, proxy: { "/api": "http://localhost:5000" } },
});
