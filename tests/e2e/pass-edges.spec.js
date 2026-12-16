// Remaining pass contracts (review 310d51c, N17 and N20): a disconnect and reconnect inside
// one task while the resolve answer is held, the stale / failed / unknown messages, the
// pass dialog dropping a late answer and showing the rate limit, camera unavailable or
// throwing, a stream arriving after Stop, typed check-in after a camera failure, the
// scanner at 360 px, and the live summary and 5 s check-out after a pass check-in.
// Desktop project only.
const { test, expect } = require('@playwright/test');
const p = require('./pass-helpers');

const { EVENT, STATUS, h, open, passOf, typeCode, fakeCamera, liveTracks } = p;
const { holdMethods, heldCount, release, callsOf } = p;

const codeOf = async (page, name) => {
  const { dialog, code } = await passOf(page, name);
  await dialog.getByRole('button', { name: 'Close' }).click();
  return code;
};
const scanner = (page) => page.getByRole('dialog', { name: 'Scan a pass' });

test('disconnect and reconnect in one task while resolve is held: no redeem', async ({
  page,
}) => {
  await h.openEvent(page, EVENT);
  const name = await h.neverCheckedIn(page, 19);
  const code = await codeOf(page, name);
  await holdMethods(page, { 'pass.resolve': 'after' });
  await typeCode(page, code);
  await heldCount(page, 1);
  await page.evaluate(() => {
    window.Meteor.disconnect();
    window.Meteor.reconnect();
  });
  await expect(page.locator('header [role=status]')).toHaveText(/Live/);
  await release(page, 0);
  await page.waitForTimeout(1_000); // proves that nothing is sent afterwards
  expect(await callsOf(page, 'pass.redeem')).toBe(0);
  await expect(page.locator(STATUS)).toHaveText(/nothing was saved/);
});

test('stale, failed and unknown results show their own messages', async ({
  page,
}) => {
  await h.openEvent(page, EVENT);
  const name = await h.neverCheckedIn(page, 20);
  const code = await codeOf(page, name);
  // Stale: the person checks in and out at this desk between resolve and redeem.
  await holdMethods(page, { 'pass.resolve': 'after' });
  await typeCode(page, code);
  await heldCount(page, 1);
  const row = await h.showPerson(page, name);
  await row.getByRole('button', { name: `Check-in ${name}` }).click();
  await row
    .getByRole('button', { name: `Check-out ${name}` })
    .click({ timeout: 8_000 });
  await expect(row.getByText(h.DATE)).toHaveCount(2);
  await release(page, 0);
  await expect(page.locator(STATUS)).toHaveText('No change. Check the list.');
  // Failed before any write, and unknown outcome without a disconnect.
  await holdMethods(page, { 'pass.resolve': 'before' });
  await typeCode(page, code);
  await heldCount(page, 1);
  await release(page, 0, 'pass-failed');
  await expect(page.locator(STATUS)).toHaveText(
    'Could not check in. Try again.'
  );
  await holdMethods(page, { 'pass.redeem': 'before' });
  await typeCode(page, code);
  await heldCount(page, 1);
  await release(page, 0, 'pass-outcome-unknown');
  await expect(page.locator(STATUS)).toHaveText(
    'The result is unknown. Check the list.'
  );
});

test('pass dialog: a late answer after close is dropped; rate limit message', async ({
  page,
}) => {
  const errors = h.watchErrors(page);
  await h.openEvent(page, EVENT);
  const name = await h.neverCheckedIn(page, 21);
  await holdMethods(page, { 'pass.issue': 'after' });
  const row = await h.showPerson(page, name);
  await row.getByRole('button', { name: `Pass ${name}` }).click();
  const dialog = page.getByRole('dialog', { name: `Pass for ${name}` });
  await heldCount(page, 1);
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await release(page, 0);
  await page.waitForTimeout(500); // proves that the dialog does not come back
  await expect(dialog).toHaveCount(0);
  await holdMethods(page, { 'pass.issue': 'before' });
  await row.getByRole('button', { name: `Pass ${name}` }).click();
  await heldCount(page, 1);
  await release(page, 0, 'too-many-requests');
  await expect(dialog.getByRole('status')).toHaveText(
    'Too many attempts. Wait a few seconds.'
  );
  expect(errors).toEqual([]);
});

[
  ['NotFoundError', 'no camera'],
  ['SYNC', 'getUserMedia throws at once'],
].forEach(([acquire, what]) => {
  test(`camera unavailable (${what}): message, then typed check-in works`, async ({
    page,
  }) => {
    await h.openEvent(page, EVENT);
    const name = await h.neverCheckedIn(page, acquire === 'SYNC' ? 22 : 23);
    const code = await codeOf(page, name);
    await fakeCamera(page, { detect: null, acquire });
    await h.openEvent(page, EVENT);
    await page.getByRole('button', { name: 'Scan QR' }).click();
    await expect(scanner(page).getByRole('status')).toHaveText(
      'Camera not available. Type the code instead.'
    );
    await scanner(page)
      .getByRole('button', { name: 'Type the code instead' })
      .click();
    await expect(page.getByLabel('Pass code')).toBeFocused();
    await typeCode(page, code);
    await expect(page.locator(STATUS)).toHaveText(`Checked in ${name}.`);
  });
});

test('a camera stream that arrives after Stop is stopped at once', async ({
  page,
}) => {
  await fakeCamera(page, { detect: null, acquire: 'HOLD' });
  await h.openEvent(page, EVENT);
  await page.getByRole('button', { name: 'Scan QR' }).click();
  await expect
    .poll(() => page.evaluate(() => Boolean(window.releaseCamera)))
    .toBe(true);
  await scanner(page).getByRole('button', { name: 'Stop' }).click();
  await expect(scanner(page)).toHaveCount(0);
  await page.evaluate(() => window.releaseCamera());
  await expect
    .poll(() => page.evaluate(() => window.cameraTracks.length))
    .toBeGreaterThan(0);
  expect(await liveTracks(page)).toBe(0);
});

test('scanner at 360 px: no overflow, wide Stop', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 760 });
  await fakeCamera(page, { detect: null });
  await h.openEvent(page, EVENT);
  await page.getByRole('button', { name: 'Scan QR' }).click();
  await expect(scanner(page).getByRole('status')).toHaveText(
    'Point the camera at the QR code.'
  );
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - window.innerWidth
  );
  expect(overflow).toBeLessThanOrEqual(0);
  const stop = await scanner(page)
    .getByRole('button', { name: 'Stop' })
    .boundingBox();
  expect(stop.height).toBeGreaterThanOrEqual(44);
  expect(stop.width).toBeGreaterThan(250);
});

test('after a pass check-in: live summary in another browser, check-out after 5 s', async ({
  browser,
}) => {
  const a = await open(browser);
  const b = await open(browser);
  try {
    const name = await h.neverCheckedIn(a.page, 24);
    const code = await codeOf(a.page, name);
    const before = await h.counts(b.page);
    await typeCode(a.page, code);
    await expect(a.page.locator(STATUS)).toHaveText(`Checked in ${name}.`);
    await expect
      .poll(() => h.counts(b.page))
      .toMatchObject({
        present: before.present + 1,
        notCheckedIn: before.notCheckedIn - 1,
      });
    const row = await h.showPerson(a.page, name);
    await expect(
      row.getByRole('button', { name: `Check-out ${name}` })
    ).toHaveCount(0);
    await expect(
      row.getByRole('button', { name: `Check-out ${name}` })
    ).toBeVisible({ timeout: 8_000 });
    expect(a.errors).toEqual([]);
    expect(b.errors).toEqual([]);
  } finally {
    await a.context.close();
    await b.context.close();
  }
});
