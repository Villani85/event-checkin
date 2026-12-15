// Rapid event switching with filters active (review 91ea18d, B2): a MutationObserver
// records every rendered state of the list while the user goes A -> B -> A without
// waiting; no snapshot may show a person of another event than the one selected at that
// moment, search and status reset on each switch, and the summary stays event-wide.
const { test, expect } = require('@playwright/test');
const h = require('./helpers');

const A = 'Challenge';
const B = 'Great Code';

// Names and counts of one event, read in a browser of its own.
const reference = async (browser, event) => {
  const context = await browser.newContext();
  try {
    const page = await context.newPage();
    await h.openEvent(page, event);
    const names = await h.attendees(page).locator('strong').allInnerTexts();
    return { names, counts: await h.counts(page) };
  } finally {
    await context.close();
  }
};

// Snapshot of the list on every DOM change: selected event label + row names.
const recordSnapshots = (page) =>
  page.evaluate(() => {
    window.snapshots = [];
    const take = () => {
      const select = document.getElementById('event');
      const event = select?.selectedOptions[0]?.textContent || '';
      const names = [
        ...document.querySelectorAll(
          'ul[aria-label="Registered people"] > li strong'
        ),
      ].map((el) => el.textContent);
      window.snapshots.push({ event, names });
    };
    new MutationObserver(take).observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
    });
  });

test('A -> B -> A with filters active never shows another event', async ({
  browser,
  page,
}) => {
  const refA = await reference(browser, A);
  const refB = await reference(browser, B);
  const errors = h.watchErrors(page);
  await h.openEvent(page, A);
  await page.getByLabel('Filter attendees').selectOption('not-checked-in');
  await page.getByLabel('Search attendees').fill('a');
  await recordSnapshots(page);

  await h.eventSelect(page).selectOption({ label: B });
  await h.eventSelect(page).selectOption({ label: A });
  await expect(page.getByText(/\d+ of \d+ registered/)).toBeVisible();

  await expect(page.getByLabel('Search attendees')).toHaveValue('');
  await expect(page.getByLabel('Filter attendees')).toHaveValue('all');
  expect(await h.attendees(page).locator('strong').allInnerTexts()).toEqual(
    refA.names
  );
  expect(await h.counts(page)).toEqual(refA.counts);

  const byEvent = { [A]: new Set(refA.names), [B]: new Set(refB.names) };
  const snapshots = await page.evaluate(() => window.snapshots);
  expect(snapshots.length).toBeGreaterThan(0);
  const foreign = snapshots.flatMap(({ event, names }) =>
    names
      .filter((name) => !byEvent[event]?.has(name))
      .map((name) => ({ event, name }))
  );
  expect(foreign).toEqual([]);
  expect(errors).toEqual([]);
});
