// Runs once before the browser tests (Playwright project dependency). On a fresh clone Meteor
// answers on port 3000 before its first client bundle is built, and a browser context that
// loaded the app in that window stays blank for good: on 15/12 reloading the same page
// failed for 9 minutes, while Playwright's retry (a new context) rendered in 1.3 s. So every
// attempt opens a NEW context and closes it, here and only here: the real tests keep strict
// timeouts and measure the app, not the build.
const { test: setup, expect } = require('@playwright/test');

setup(
  'app has built and serves its first page',
  async ({ browser, baseURL }) => {
    setup.setTimeout(600_000);
    await expect(async () => {
      const context = await browser.newContext({ baseURL });
      try {
        const page = await context.newPage();
        await page.goto('/');
        await expect(
          page.getByRole('heading', { name: 'Event Check-in' })
        ).toBeVisible({ timeout: 10_000 });
      } finally {
        await context.close();
      }
    }).toPass({ timeout: 540_000, intervals: [2_000] });
  }
);
