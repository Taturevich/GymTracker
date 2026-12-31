import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "e2e",
  use: { baseURL: "http://127.0.0.1:4173", reducedMotion: "reduce" },
  webServer: {
    command: "npm run preview",
    url: "http://127.0.0.1:4173",
    timeout: 30000,
  },
});
