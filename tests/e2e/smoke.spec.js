// Smoke test: the app opens on port 3000, connects over DDP, and logs no console errors.
const { test, expect } = require('@playwright/test');

test('home page loads and connects without console errors', async ({
  page,
}) => {
  const errors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  const response = await page.goto('/');
  // Meteor's bundled SockJS needs `unload`; see imports/startup/server/permissions-policy.js.
  expect(response.headers()['permissions-policy']).toBe('unload=(self)');
  // Default 5 s on purpose: the first client build is waited for in warmup.setup.js.
  await expect(
    page.getByRole('heading', { name: 'Event Check-in' })
  ).toBeVisible();
  // Wait for the real-time connection instead of an arbitrary timeout.
  await page.waitForFunction(() => window.Meteor?.status().connected === true);

  expect(errors).toEqual([]);
});
