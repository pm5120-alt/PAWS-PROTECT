import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import basicSsl from "@vitejs/plugin-basic-ssl";

export default defineConfig({
  base: process.env.VITE_BASE_PATH || '/PAWS-PROTECT/',
  plugins: [react(), ...(process.env.VITE_HTTPS === "true" ? [basicSsl()] : [])],
  server: {
    host: true,
    port: 5173,
  },
});
