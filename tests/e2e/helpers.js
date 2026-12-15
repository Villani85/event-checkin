// Shared steps for the browser tests. Tests pick people by an offset among those who never
// checked in, so tests running in parallel never act on the same person, and the persistent test
// database needs a reset only after many runs (`test:meteor` reseeds it).
const { expect } = require('@playwright/test');

const eventSelect = (page) => page.getByLabel('Event', { exact: true });
const statusFilter = (page) => page.getByLabel('Filter attendees');
const search = (page) => page.getByLabel('Search attendees');
// Rows of the attendee list only (the company panel is a list too).
const attendees = (page) =>
  page.getByRole('list', { name: 'Registered people' }).getByRole('listitem');

// Collects console errors and page errors; assert it is empty at the end of a test.
const watchErrors = (page) => {
  const errors = [];
  page.on(
    'console',
    (msg) => msg.type() === 'error' && errors.push(msg.text())
  );
  page.on('pageerror', (err) => errors.push(err.message));
  return errors;
};

const openEvent = async (page, event) => {
  await page.goto('/');
  await eventSelect(page).selectOption({ label: event });
  await expect(page.getByText(/\d+ of \d+ registered/)).toBeVisible();
};

// The name of the n-th person who never checked in.
const neverCheckedIn = async (page, offset, where = () => true) => {
  await statusFilter(page).selectOption('not-checked-in');
  const rows = attendees(page);
  await expect(rows.first()).toBeVisible();
  const texts = await rows.allInnerTexts();
  const matches = texts.filter(where);
  const button = /Check-in (.+)/.exec(matches[offset])[1].trim();
  await statusFilter(page).selectOption('all');
  return button;
};

// Shows only that person's row and returns it.
const showPerson = async (page, name) => {
  await search(page).fill(name);
  const row = attendees(page).filter({ hasText: name });
  await expect(row).toHaveCount(1);
  return row;
};

const count = async (page, label) =>
  page
    .getByRole('region', { name: 'Event summary' })
    .getByRole('article')
    .filter({ hasText: label })
    .locator('p')
    .first()
    .innerText();

const counts = async (page) => ({
  present: Number(await count(page, 'Currently present')),
  notCheckedIn: Number(await count(page, 'Not checked in')),
  checkedOut: Number(
    await page
      .getByRole('region', { name: 'Attendees by company' })
      .getByText('Checked out')
      .locator('..')
      .locator('strong')
      .innerText()
  ),
});

// Below xl the panel shows three companies: like a user, open the full list first.
const companyCount = async (page, company) => {
  const panel = page.getByRole('region', { name: 'Attendees by company' });
  const more = panel.getByRole('button', { name: /^Show all/ });
  if (await more.isVisible()) await more.click();
  const bar = panel
    .getByRole('listitem')
    .filter({ has: page.getByText(company, { exact: true }) });
  return (await bar.count())
    ? Number(await bar.locator('strong').textContent())
    : 0;
};

const DATE = /\d{2}\/\d{2}\/\d{4}, \d{2}:\d{2}/;

module.exports = {
  DATE,
  eventSelect,
  attendees,
  watchErrors,
  openEvent,
  neverCheckedIn,
  showPerson,
  counts,
  companyCount,
};
