import { defineConfig } from '@playwright/test';
import fs from 'node:fs';

const chrome = process.env.PLAYWRIGHT_CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  use: {
    baseURL: 'http://localhost:4173',
    headless: true,
    launchOptions: fs.existsSync(chrome) ? { executablePath: chrome } : {},
    trace: 'retain-on-failure',
  },
  webServer: { command: 'npm run preview -- --port 4173', port: 4173, reuseExistingServer: true },
});
