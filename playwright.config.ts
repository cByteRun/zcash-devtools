import { defineConfig } from '@playwright/test'
export default defineConfig({
  testDir: 'tests',
  testMatch: 'browser.spec.ts',
  use: {
    baseURL: 'http://localhost:4173',
    ...(process.env.CHROME_PATH ? { launchOptions: { executablePath: process.env.CHROME_PATH } } : {}),
  },
  webServer: {
    command: 'npm run preview -- --host localhost --port 4173 --strictPort',
    url: 'http://localhost:4173',
    timeout: 12000,
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 945 } } },
    { name: 'mobile', use: { viewport: { width: 375, height: 815 } } },
  ],
})
