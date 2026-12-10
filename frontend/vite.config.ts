import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import basicSsl from "@vitejs/plugin-basic-ssl";

// `npm run dev:phone` serves over HTTPS with a self-signed certificate, because phone
// browsers only allow the microphone on https:// (or on localhost).
export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), ...(mode === "phone" ? [basicSsl()] : [])],
  server: {
    host: true, // so a phone on the same Wi-Fi can open it
    port: 5173,
    proxy: { "/api": "http://localhost:4000" },
  },
}));
