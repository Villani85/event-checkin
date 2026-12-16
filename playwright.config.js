// End-to-end tests in a real browser: starts the app with the official command on port 3000.
const { defineConfig, devices } = require('@playwright/test');

module.exports = defineConfig({
  testDir: './tests/e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  // One test at a time: the summary counts are event-wide, so a test running in parallel
  // on the same event would change the numbers another test is asserting.
  workers: 1,
  forbidOnly: true,
  // Output in a dot folder, which Meteor's watcher skips: a new folder in the project root
  // (test-results/, also under tests/) made the dev server restart mid-run and serve 503.
  outputDir: '.e2e-output/test-results',
  reporter: [
    ['list'],
    ['html', { open: 'never', outputFolder: '.e2e-output/report' }],
  ],
  use: {
    baseURL: 'http://localhost:3000',
    trace: 'retain-on-failure',
  },
  projects: [
    // Waits for Meteor's first client build once; see tests/e2e/warmup.setup.js.
    { name: 'warmup', testMatch: /warmup\.setup\.js/ },
    {
      name: 'desktop',
      dependencies: ['warmup'],
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'mobile',
      dependencies: ['warmup'],
      // Two-browser real-time and clock checks run once, on desktop.
      testIgnore:
        /(realtime|clock|clock-lifecycle|event-switch|pass|pass-scan|pass-states|pass-edges)\.spec\.js/,
      use: { ...devices['Pixel 7'] },
    },
  ],
  webServer: {
    command: 'meteor npm start',
    url: 'http://localhost:3000',
    reuseExistingServer: !process.env.CI,
    timeout: 600_000,
    // The app log goes into the test output, so a restart or crash is visible.
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
