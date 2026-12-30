import { defineConfig } from "@playwright/test";

/** The real pages in a real browser. Sign-Speak and the comparison are replaced by saved answers, so nothing is spent. */
export default defineConfig({
  testDir: "test/browser",
  testMatch: "*.pw.ts",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  use: {
    baseURL: "http://localhost:4173",
    launchOptions: { executablePath: process.env.CHROMIUM_PATH, args: ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required", "--enable-unsafe-swiftshader"] },
  },
  webServer: { command: "bunx vite preview --port 4173 --strictPort", port: 4173 },
});
