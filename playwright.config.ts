import { defineConfig, devices } from '@playwright/test'
import { sitePath } from './lib/paths'

const port = process.env.SOLARATLAS_PORT ?? '8080'
const baseURL = `http://127.0.0.1:${port}`

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.e2e.ts',
  fullyParallel: true,
  workers: 2,
  timeout: 30_000,
  reporter: 'list',
  use: { baseURL, trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 850 } } },
  ],
  webServer: {
    command: 'npm run serve',
    url: baseURL + sitePath('/'),
    reuseExistingServer: true,
    timeout: 20_000,
  },
})
