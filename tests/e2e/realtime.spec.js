// Real time across browsers (desktop project only, event "I love code"): check-in and
// check-out propagate, a disconnected browser catches up on reconnect, two simultaneous
// check-ins of the same person count once, and switching events never mixes events.
const { test, expect } = require('@playwright/test');
const h = require('./helpers');

const EVENT = 'I love code';

// Opens a browser of its own; closes it itself if opening fails.
const openBrowser = async (browser, event) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    const errors = h.watchErrors(page);
    if (event) await h.openEvent(page, event);
    return { context, page, errors };
  } catch (error) {
    await context.close();
    throw error;
  }
};

const withBrowsers = async (browser, run) => {
  const opened = [];
  try {
    await run(async (event) => {
      const one = await openBrowser(browser, event);
      opened.push(one);
      return one;
    });
    opened.forEach(({ errors }) => expect(errors).toEqual([]));
  } finally {
    await Promise.all(opened.map(({ context }) => context.close()));
  }
};

test('check-in and check-out in one browser appear in another', async ({
  browser,
}) => {
  await withBrowsers(browser, async (open) => {
    const a = await open(EVENT);
    const b = await open(EVENT);
    const name = await h.neverCheckedIn(a.page, 0);
    const rowA = await h.showPerson(a.page, name);
    const rowB = await h.showPerson(b.page, name);
    const before = await h.counts(b.page);
    await rowA.getByRole('button', { name: `Check-in ${name}` }).click();
    await expect(rowB).toContainText(h.DATE);
    await expect
      .poll(() => h.counts(b.page))
      .toMatchObject({ present: before.present + 1 });
    await rowA
      .getByRole('button', { name: `Check-out ${name}` })
      .click({ timeout: 8_000 });
    await expect(rowB.getByText(h.DATE)).toHaveCount(2);
    await expect
      .poll(() => h.counts(b.page))
      .toMatchObject({ present: before.present });
  });
});

test('a disconnected browser shows the right state after reconnecting', async ({
  browser,
}) => {
  await withBrowsers(browser, async (open) => {
    const a = await open(EVENT);
    const b = await open(EVENT);
    const name = await h.neverCheckedIn(a.page, 1);
    const rowA = await h.showPerson(a.page, name);
    const rowB = await h.showPerson(b.page, name);
    await b.page.evaluate(() => window.Meteor.disconnect());
    await expect(b.page.locator('header [role=status]')).toHaveText(
      /Reconnecting/
    );
    await expect(
      rowB.getByRole('button', { name: `Check-in ${name}` })
    ).toBeDisabled();
    await expect(
      rowB.getByRole('button', { name: `Pass ${name}` })
    ).toBeDisabled();
    await rowA.getByRole('button', { name: `Check-in ${name}` }).click();
    await rowA
      .getByRole('button', { name: `Check-out ${name}` })
      .click({ timeout: 8_000 });
    await expect(rowA.getByText(h.DATE)).toHaveCount(2);
    await b.page.evaluate(() => window.Meteor.reconnect());
    await expect(b.page.locator('header [role=status]')).toHaveText(/Live/);
    await expect(rowB.getByText(h.DATE)).toHaveCount(2);
    await expect(
      rowB.getByRole('button', { name: `Check-in ${name}` })
    ).toBeEnabled();
  });
});

test('two browsers checking in the same person at once count once', async ({
  browser,
}) => {
  await withBrowsers(browser, async (open) => {
    const a = await open(EVENT);
    const b = await open(EVENT);
    const name = await h.neverCheckedIn(a.page, 2);
    const rows = [
      await h.showPerson(a.page, name),
      await h.showPerson(b.page, name),
    ];
    const before = await h.counts(a.page);
    await Promise.all(
      rows.map((row) =>
        row.getByRole('button', { name: `Check-in ${name}` }).click()
      )
    );
    await expect
      .poll(() => h.counts(a.page))
      .toMatchObject({ present: before.present + 1 });
    await expect
      .poll(() => h.counts(b.page))
      .toMatchObject({ present: before.present + 1 });
  });
});

test('switching events shows only the selected event', async ({ browser }) => {
  await withBrowsers(browser, async (open) => {
    const reference = await open('Great Code');
    const expected = await h
      .attendees(reference.page)
      .locator('strong')
      .allInnerTexts();
    const { page } = await open('Challenge');
    await h.eventSelect(page).selectOption({ label: 'Great Code' });
    await expect(page.getByText(/\d+ of \d+ registered/)).toBeVisible();
    expect(await h.attendees(page).locator('strong').allInnerTexts()).toEqual(
      expected
    );
    await h.eventSelect(page).selectOption('');
    await expect(h.attendees(page)).toHaveCount(0);
    await expect(
      page.getByText('Select an event to see who is in.')
    ).toBeVisible();
    await expect(
      page.getByRole('region', { name: 'Event summary' })
    ).toContainText('—');
  });
});
