import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET } = loadEnv(mode, process.cwd(), "API_");
  const proxy = {
    "/api": { target: API_PROXY_TARGET || "http://127.0.0.1:3315" },
  };
  return {
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: "motion",
                test: /node_modules\/(framer-motion|motion-dom|motion-utils)\//,
              },
              {
                name: "react",
                test: /node_modules\/(react|react-dom|scheduler)\//,
              },
            ],
          },
        },
      },
    },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
    },
    server: { port: 5515, strictPort: true, proxy },
    preview: { port: 5515, strictPort: true, proxy },
    test: {
      environment: "node",
      include: ["tests/**/*.test.{ts,tsx}"],
    },
  };
});
