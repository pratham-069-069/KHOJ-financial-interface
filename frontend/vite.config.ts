import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: true, // so a phone on the same Wi-Fi can open it
    port: 5173,
    proxy: { "/api": "http://localhost:4000" },
  },
});
