// The event pass in a real browser: show a pass (QR + code, keyboard, focus return, axe,
// print), check in by typed code in one browser and see it live in another, every result
// message, offline state, and the lost-resolve case: the resolve answer is held, the
// connection drops, another desk checks the person in and out, and no redeem is ever sent.
// Desktop only.
const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const p = require('./pass-helpers');

const { EVENT, STATUS, h, open, passOf, typeCode } = p;

test('show a pass: QR and code, Esc closes, focus returns, no axe violation', async ({
  page,
}) => {
  const errors = h.watchErrors(page);
  await h.openEvent(page, EVENT);
  const name = await h.neverCheckedIn(page, 10);
  const { row, dialog, code } = await passOf(page, name);
  expect(code).toMatch(/^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    violations.filter((v) => ['serious', 'critical'].includes(v.impact))
  ).toEqual([]);
  await page.emulateMedia({ media: 'print' });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Attendees' })).toBeHidden();
  await page.emulateMedia({ media: 'screen' });
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(row.getByRole('button', { name: `Pass ${name}` })).toBeFocused();
  const again = await passOf(page, name);
  expect(again.code).toBe(code);
  expect(errors).toEqual([]);
});

test('typed code checks in, live in a second browser; every result message', async ({
  browser,
}) => {
  const a = await open(browser);
  const b = await open(browser);
  try {
    const name = await h.neverCheckedIn(a.page, 11);
    const { dialog, code } = await passOf(a.page, name);
    await dialog.getByRole('button', { name: 'Close' }).click();
    const rowB = await h.showPerson(b.page, name);
    await typeCode(a.page, ` ${code.toLowerCase().replace('-', ' ')} `);
    await expect(a.page.locator(STATUS)).toHaveText(`Checked in ${name}.`);
    await expect(a.page.getByLabel('Pass code')).toHaveValue('');
    await expect(rowB.getByText(h.DATE)).toHaveCount(1);
    await typeCode(a.page, code);
    await expect(a.page.locator(STATUS)).toHaveText(
      `${name} is already checked in.`
    );
    await typeCode(a.page, 'ZZZZ-ZZZZ');
    await expect(a.page.locator(STATUS)).toHaveText(
      'No pass with this code for this event.'
    );
    await typeCode(a.page, 'ABC');
    await expect(a.page.locator(STATUS)).toHaveText(/^Invalid code/);
    expect(a.errors).toEqual([]);
    expect(b.errors).toEqual([]);
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

test('offline: the pass form is disabled with the reason', async ({ page }) => {
  await h.openEvent(page, EVENT);
  await page.evaluate(() => window.Meteor.disconnect());
  await expect(page.getByLabel('Pass code')).toBeDisabled();
  await expect(page.locator(STATUS)).toHaveText(
    'Offline: pass check-in is paused.'
  );
  await page.evaluate(() => window.Meteor.reconnect());
  await expect(page.getByLabel('Pass code')).toBeEnabled();
  // N19: after a result, going offline still says why the form is disabled.
  await typeCode(page, 'ZZZZ-ZZZZ');
  await expect(page.locator(STATUS)).toHaveText(
    'No pass with this code for this event.'
  );
  await page.evaluate(() => window.Meteor.disconnect());
  await expect(page.locator(STATUS)).toHaveText(
    'No pass with this code for this event. Offline: pass check-in is paused.'
  );
  await page.evaluate(() => window.Meteor.reconnect());
  await expect(page.locator(STATUS)).toHaveText(
    'No pass with this code for this event.'
  );
});

test('lost resolve: another desk checks in and out meanwhile, no redeem is sent', async ({
  browser,
}) => {
  const a = await open(browser);
  const b = await open(browser);
  try {
    const name = await h.neverCheckedIn(a.page, 12);
    const { dialog, code } = await passOf(a.page, name);
    await dialog.getByRole('button', { name: 'Close' }).click();
    // 'after': the server reads the person (never checked in) and its answer is held.
    await p.holdMethods(a.page, { 'pass.resolve': 'after' });
    await typeCode(a.page, code);
    await p.heldCount(a.page, 1);
    await a.page.evaluate(() => window.Meteor.disconnect());
    await expect(a.page.locator(STATUS)).toHaveText(/nothing was saved/);
    const rowB = await h.showPerson(b.page, name);
    await rowB.getByRole('button', { name: `Check-in ${name}` }).click();
    await rowB
      .getByRole('button', { name: `Check-out ${name}` })
      .click({ timeout: 8_000 });
    await expect(rowB.getByText(h.DATE)).toHaveCount(2);
    await a.page.evaluate(() => window.Meteor.reconnect());
    await p.release(a.page, 0);
    // The held answer ('ready', never checked in) predates the other desk's visit and must
    // not be redeemed.
    await a.page.waitForTimeout(1_000); // proves that nothing is sent afterwards
    expect(await p.callsOf(a.page, 'pass.redeem')).toBe(0);
    await expect(a.page.locator(STATUS)).toHaveText(/nothing was saved/);
    await expect(rowB.getByText(h.DATE)).toHaveCount(2);
    // A new explicit submission resolves again and opens the next visit (N17): its redeem
    // carries the visit the other desk closed, read here from the client's own copy.
    const closed = await a.page.evaluate((fullName) => {
      const { people } = window.Meteor.connection._mongo_livedata_collections;
      const person = people
        .find()
        .fetch()
        .find((one) => `${one.firstName} ${one.lastName}` === fullName);
      return { eventId: person.communityId, visitId: person.visitId };
    }, name);
    expect(closed.visitId).toEqual(expect.any(String));
    await p.holdMethods(a.page, {});
    await typeCode(a.page, code);
    await expect(a.page.locator(STATUS)).toHaveText(`Checked in ${name}.`);
    await expect(rowB.getByText(h.DATE)).toHaveCount(1);
    const calls = await p.passCalls(a.page);
    expect(calls).toEqual([
      ['pass.resolve', closed.eventId, code],
      ['pass.redeem', closed.eventId, code, closed.visitId],
    ]);
  } finally {
    await a.context.close();
    await b.context.close();
  }
});

// B12 (review 310d51c): with the whole unfiltered list on screen, printing gives exactly one
// page with the ticket; nothing else of the app takes space in print.
test('print: one page with only the ticket, whole list on screen', async ({
  page,
}) => {
  await h.openEvent(page, EVENT);
  const name = await h.neverCheckedIn(page, 18);
  const pages = async () =>
    (await page.pdf({ printBackground: false }))
      .toString('latin1')
      .match(/\/Type\s*\/Page\b/g).length;
  // N21: without an open pass the page prints as usual (the whole list, many pages).
  expect(await pages()).toBeGreaterThan(1);
  await page.getByRole('button', { name: `Pass ${name}` }).click();
  const dialog = page.getByRole('dialog', { name: `Pass for ${name}` });
  await expect(dialog.getByRole('img', { name: /QR code/ })).toBeVisible();
  expect(await pages()).toBe(1);
  await page.emulateMedia({ media: 'print' });
  await expect(dialog.getByRole('img', { name: /QR code/ })).toBeVisible();
  await expect(page.locator('#app')).toBeHidden();
});
