// Pass edge cases with method answers held in the page: redeem applied but its answer lost
// (resent redeem must not read as "no change"), double Enter, an answer arriving after
// A→B→A, the rate limit, the pass dialog's loading and error states, and no horizontal
// overflow from 360 to 1440 px. Desktop project only (viewport set per test).
const { test, expect } = require('@playwright/test');
const p = require('./pass-helpers');

const { EVENT, OTHER_EVENT, STATUS, h, open, passOf, typeCode } = p;
const { holdMethods, heldCount, release, callsOf } = p;

const codeOf = async (page, name) => {
  const { dialog, code } = await passOf(page, name);
  await dialog.getByRole('button', { name: 'Close' }).click();
  return code;
};

test('redeem applied, answer lost: resent redeem shows "unknown", one visit', async ({
  browser,
}) => {
  const a = await open(browser);
  const b = await open(browser);
  try {
    const name = await h.neverCheckedIn(a.page, 14);
    const code = await codeOf(a.page, name);
    const rowB = await h.showPerson(b.page, name);
    await holdMethods(a.page, { 'pass.redeem': 'resend' });
    await typeCode(a.page, code);
    await heldCount(a.page, 1);
    await expect(rowB.getByText(h.DATE)).toHaveCount(1);
    await a.page.evaluate(() => window.Meteor.disconnect());
    await a.page.evaluate(() => window.Meteor.reconnect());
    await release(a.page, 0);
    await expect(a.page.locator(STATUS)).toHaveText(
      'Connection lost: the result is unknown. Check the list.'
    );
    await expect(rowB.getByText(h.DATE)).toHaveCount(1);
    expect(await callsOf(a.page, 'pass.redeem')).toBe(1);
    expect(a.errors).toEqual([]);
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test('double Enter sends one resolve; an answer after A→B→A sends no redeem', async ({
  page,
}) => {
  await h.openEvent(page, EVENT);
  const name = await h.neverCheckedIn(page, 15);
  const code = await codeOf(page, name);
  await holdMethods(page, { 'pass.resolve': 'before' });
  await page.getByLabel('Pass code').fill(code);
  await page.getByLabel('Pass code').press('Enter');
  await page.getByLabel('Pass code').press('Enter');
  await heldCount(page, 1);
  expect(await callsOf(page, 'pass.resolve')).toBe(1);
  await h.eventSelect(page).selectOption({ label: OTHER_EVENT });
  await h.eventSelect(page).selectOption({ label: EVENT });
  await expect(page.getByText(/\d+ of \d+ registered/)).toBeVisible();
  await release(page, 0);
  await page.waitForTimeout(1_000); // proves that nothing is sent afterwards
  expect(await callsOf(page, 'pass.redeem')).toBe(0);
  await expect(page.locator(STATUS)).toHaveText('');
  const row = await h.showPerson(page, name);
  await expect(row.getByText(h.DATE)).toHaveCount(0);
});

test('rate limit: the 11th attempt in 10 s is refused with its message', async ({
  page,
}) => {
  await h.openEvent(page, EVENT);
  await holdMethods(page, {});
  const checkIn = page.getByRole('button', { name: 'Check in', exact: true });
  // Ten unknown codes, one after the other (each answer before the next attempt).
  const attempt = async (left, sent) => {
    if (!left) return;
    await typeCode(page, 'ZZZZ-ZZZZ');
    await expect.poll(() => callsOf(page, 'pass.resolve')).toBe(sent + 1);
    await expect(checkIn).toBeEnabled();
    await attempt(left - 1, sent + 1);
  };
  await attempt(10, 0);
  await expect(page.locator(STATUS)).toHaveText(
    'No pass with this code for this event.'
  );
  await typeCode(page, 'ZZZZ-ZZZZ');
  await expect(page.locator(STATUS)).toHaveText(
    'Too many attempts. Wait a few seconds.'
  );
});

test('pass dialog: loading, error with retry, then the pass', async ({
  page,
}) => {
  await h.openEvent(page, EVENT);
  const name = await h.neverCheckedIn(page, 16);
  await holdMethods(page, { 'pass.issue': 'before' });
  const row = await h.showPerson(page, name);
  await row.getByRole('button', { name: `Pass ${name}` }).click();
  const dialog = page.getByRole('dialog', { name: `Pass for ${name}` });
  await expect(dialog.getByRole('status')).toHaveText('Creating the pass…');
  await expect(dialog.getByRole('button', { name: 'Print' })).toBeDisabled();
  await heldCount(page, 1);
  await release(page, 0, 'pass-unavailable');
  await expect(dialog.getByRole('status')).toHaveText(
    'Passes are not available right now.'
  );
  await dialog.getByRole('button', { name: 'Try again' }).click();
  await heldCount(page, 2);
  await release(page, 1);
  await expect(
    dialog.getByRole('img', { name: /QR code of pass/ })
  ).toBeVisible();
});

[360, 390, 768, 1280, 1440].forEach((width) => {
  test(`no horizontal overflow at ${width} px, list and pass dialog`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 800 });
    await h.openEvent(page, EVENT);
    const overflow = () =>
      page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth
      );
    expect(await overflow()).toBeLessThanOrEqual(0);
    const name = await h.neverCheckedIn(page, 0);
    await passOf(page, name);
    expect(await overflow()).toBeLessThanOrEqual(0);
  });
});
