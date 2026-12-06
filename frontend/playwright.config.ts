import fs from "fs";
import path from "path";
import { defineConfig } from "@playwright/test";

const localChrome = path.join(
  process.env.LOCALAPPDATA || "",
  "ms-playwright",
  "chromium-1193",
  "chrome-win",
  "chrome.exe"
);

const executablePath =
  process.env.PLAYWRIGHT_EXECUTABLE_PATH ||
  (fs.existsSync(localChrome) ? localChrome : undefined);

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30000,
  use: {
    baseURL: process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000",
    headless: true,
    launchOptions: executablePath ? { executablePath } : undefined,
  },
});
