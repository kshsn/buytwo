import { defineConfig } from "@playwright/test";

const PORT = 3130;
export const DB_PORT = 5545;

// The app runs as a production build against an in-memory Postgres (PGlite over a socket),
// started by e2e/db-server.ts. Nothing here touches a real database.
export default defineConfig({
  testDir: "e2e",
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: [["list"]],
  use: { baseURL: `http://localhost:${PORT}`, locale: "ar" },
  webServer: [
    {
      command: "node node_modules/tsx/dist/cli.mjs e2e/db-server.ts",
      port: DB_PORT,
      timeout: 120_000,
      reuseExistingServer: false,
    },
    {
    command: `npm run build && node node_modules/next/dist/bin/next start -p ${PORT}`,
    url: `http://localhost:${PORT}/api/health`,
    timeout: 300_000,
    reuseExistingServer: false,
    env: {
      DATABASE_URL: `postgresql://postgres:postgres@127.0.0.1:${DB_PORT}/postgres`,
      DB_POOL_MAX: "1",
      SESSION_SECRET: "e2e-session-secret-e2e-session-secret-1234",
      IMAGE_DIR: "e2e/.images",
      WHATSAPP_NUMBER: "967700000000",
      WALLET_NUMBER: "E2E-WALLET-0000",
    },
    },
  ],
});
