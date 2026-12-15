// The README flow in a real browser, on desktop and mobile (each project its own event):
// selector, list, check-in, check-out only after 5 s, summary deltas (company and N/A),
// re-entry, persistence after reload, and no console errors along the way.
const { test, expect } = require('@playwright/test');
const h = require('./helpers');

const EVENT_BY_PROJECT = { desktop: 'Challenge', mobile: 'Great Code' };
const event = (testInfo) => EVENT_BY_PROJECT[testInfo.project.name];
const companyOf = (text) => /Company\s+(.+)/.exec(text)[1].trim();

test('default selector and empty states before choosing an event', async ({
  page,
}) => {
  const errors = h.watchErrors(page);
  await page.goto('/');
  await expect(h.eventSelect(page).locator('option').first()).toHaveText(
    'Select an event'
  );
  await expect(
    page.getByText('Select an event to see attendees.')
  ).toBeVisible();
  await expect(
    page.getByText('Select an event to see who is in.')
  ).toBeVisible();
  await expect(h.attendees(page)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('check-in, check-out after 5 s, re-entry: counts, company, dates', async ({
  page,
}, testInfo) => {
  const errors = h.watchErrors(page);
  await h.openEvent(page, event(testInfo));
  const name = await h.neverCheckedIn(
    page,
    0,
    (t) => !/Company\s+N\/A/.test(t)
  );
  const row = await h.showPerson(page, name);
  const company = companyOf(await row.innerText());
  const before = await h.counts(page);
  const companyBefore = await h.companyCount(page, company);

  await row.getByRole('button', { name: `Check-in ${name}` }).click();
  const checkOut = row.getByRole('button', { name: `Check-out ${name}` });
  await expect(row).toContainText(h.DATE);
  await expect(checkOut).toBeHidden();
  await expect
    .poll(() => h.counts(page))
    .toEqual({
      present: before.present + 1,
      notCheckedIn: before.notCheckedIn - 1,
      checkedOut: before.checkedOut,
    });
  expect(await h.companyCount(page, company)).toBe(companyBefore + 1);

  await expect(checkOut).toBeVisible({ timeout: 8_000 });
  await checkOut.click();
  await expect(
    row.getByRole('button', { name: `Check-in ${name}` })
  ).toBeVisible();
  await expect(row.getByText(h.DATE)).toHaveCount(2);
  await expect
    .poll(() => h.counts(page))
    .toEqual({
      present: before.present,
      notCheckedIn: before.notCheckedIn - 1,
      checkedOut: before.checkedOut + 1,
    });

  await row.getByRole('button', { name: `Check-in ${name}` }).click();
  await expect
    .poll(() => h.counts(page))
    .toEqual({
      present: before.present + 1,
      notCheckedIn: before.notCheckedIn - 1,
      checkedOut: before.checkedOut,
    });
  expect(errors).toEqual([]);
});

test('a person without company counts under N/A, and data survive a reload', async ({
  page,
}, testInfo) => {
  const errors = h.watchErrors(page);
  await h.openEvent(page, event(testInfo));
  const name = await h.neverCheckedIn(page, 0, (t) => /Company\s+N\/A/.test(t));
  const row = await h.showPerson(page, name);
  const before = await h.companyCount(page, 'N/A');
  await row.getByRole('button', { name: `Check-in ${name}` }).click();
  await expect.poll(() => h.companyCount(page, 'N/A')).toBe(before + 1);
  await expect(row).toContainText(h.DATE);
  const dates = await row.innerText();

  await page.reload();
  await h.eventSelect(page).selectOption({ label: event(testInfo) });
  const again = await h.showPerson(page, name);
  await expect(again).toContainText(h.DATE.exec(dates)[0]);
  expect(await h.companyCount(page, 'N/A')).toBe(before + 1);
  expect(errors).toEqual([]);
});
