import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'browser',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4174',
    launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
    screenshot: 'only-on-failure',
  },
  webServer: {
    command: 'npx --no-install serve dist --listen tcp://127.0.0.1:4174',
    url: 'http://127.0.0.1:4174',
    reuseExistingServer: false,
  },
})
