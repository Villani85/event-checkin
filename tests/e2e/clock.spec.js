// The check-out button follows the SERVER clock (review c669b45 B1): with the browser's wall
// clock one hour ahead or behind it is still hidden at check-in and appears after about 5 s.
// Only this browser's clock is faked (Playwright clock); the PC and server clocks are not.
const { test, expect } = require('@playwright/test');
const h = require('./helpers');

const EVENT = 'I love code';
const HOUR = 3_600_000;

[
  { label: 'one hour ahead', offset: HOUR, pick: 3 },
  { label: 'one hour behind', offset: -HOUR, pick: 4 },
].forEach(({ label, offset, pick }) => {
  test(`check-out waits 5 s on the server clock with the browser ${label}`, async ({
    page,
  }) => {
    const errors = h.watchErrors(page);
    await page.clock.install({ time: new Date(Date.now() + offset) });
    await h.openEvent(page, EVENT);
    const name = await h.neverCheckedIn(page, pick);
    const row = await h.showPerson(page, name);
    await row.getByRole('button', { name: `Check-in ${name}` }).click();
    await expect(row).toContainText(h.DATE);
    const checkOut = row.getByRole('button', { name: `Check-out ${name}` });
    await expect(checkOut).toBeHidden();
    const start = Date.now();
    await expect(checkOut).toBeVisible({ timeout: 8_000 });
    expect(Date.now() - start).toBeGreaterThan(3_000);
    expect(errors).toEqual([]);
  });
});
