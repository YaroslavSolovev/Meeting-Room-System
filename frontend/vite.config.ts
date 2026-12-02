import react from "@vitejs/plugin-react";
import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

export default defineConfig(({ mode }) => {
  const { API_PROXY_TARGET } = loadEnv(mode, process.cwd(), "API_PROXY_TARGET");
  const target = API_PROXY_TARGET?.trim() || `http://127.0.0.1:${process.env.PORT || 3000}`;

  return {
    plugins: [react()],
    server: {
      proxy: {
        "/api/v1": { target, ws: true, changeOrigin: true },
      },
    },
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
    },
  };
});
