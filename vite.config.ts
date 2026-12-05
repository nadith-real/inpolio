import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import path from "node:path";

// Allowed hosts can be pinned via ALLOWED_HOSTS (comma-separated). When unset,
// Vite allows all hosts so the app runs on localhost, previews and custom domains.
const allowedHostsEnv = process.env.ALLOWED_HOSTS?.split(",").map((h) => h.trim()).filter(Boolean);

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    host: "0.0.0.0",
    port: 5173,
    allowedHosts: allowedHostsEnv?.length ? allowedHostsEnv : true,
    proxy: {
      "/telegram": {
        target: "https://api.telegram.org",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/telegram/, ""),
      },
    },
  },
  preview: {
    host: "0.0.0.0",
    port: 4173,
    allowedHosts: allowedHostsEnv?.length ? allowedHostsEnv : true,
    proxy: {
      "/telegram": {
        target: "https://api.telegram.org",
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/telegram/, ""),
      },
    },
  },
});
