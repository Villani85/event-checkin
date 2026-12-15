// Automated accessibility check (axe, WCAG 2.x A/AA rules) on the main states: no event,
// event selected, a checked-in person, the expanded company panel and the filters. Serious
// and critical violations fail; minor and moderate ones are listed in the test output so
// they are investigated, not hidden (review 91ea18d). Keyboard order is checked separately.
const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const h = require('./helpers');

const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'];

const audit = async (page, state) => {
  const { violations } = await new AxeBuilder({ page })
    .withTags(TAGS)
    .analyze();
  const summary = violations.map(
    (v) => `${v.impact} ${v.id} (${v.nodes.length})`
  );
  if (summary.length) {
    test.info().annotations.push({
      type: `axe ${state}`,
      description: summary.join(', '),
    });
  }
  const blocking = violations.filter((v) =>
    ['serious', 'critical'].includes(v.impact)
  );
  expect(
    blocking.map((v) => `${v.id}: ${v.help}`),
    state
  ).toEqual([]);
};

test('no serious or critical axe violations in the main states', async ({
  page,
}) => {
  await page.goto('/');
  await expect(h.eventSelect(page)).toBeVisible();
  await audit(page, 'no event');

  await h.openEvent(page, 'I love code');
  await audit(page, 'event selected');

  const more = page.getByRole('button', { name: /^Show all/ });
  if (await more.isVisible()) {
    await more.click();
    await audit(page, 'companies expanded');
  }
  await page.getByLabel('Filter attendees').selectOption('present');
  await page.getByLabel('Search attendees').fill('a');
  await audit(page, 'filters active');
});

// Accessible name of the focused element after each Tab, one at a time.
const focusedName = (page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    const label = el.labels && el.labels[0] ? el.labels[0].textContent : '';
    return (el.getAttribute('aria-label') || label || el.textContent)
      .trim()
      .slice(0, 40);
  });
const tabOrder = async (page, steps) => {
  if (steps === 0) return [];
  await page.keyboard.press('Tab');
  const name = await focusedName(page);
  return [name, ...(await tabOrder(page, steps - 1))];
};

test('keyboard reaches the event selector, filters and a row action in order', async ({
  page,
}) => {
  await h.openEvent(page, 'I love code');
  await h.eventSelect(page).focus();
  const order = await tabOrder(page, 6);
  const searchAt = order.indexOf('Search attendees');
  const filterAt = order.findIndex((label) =>
    /All attendees|Filter/.test(label)
  );
  const actionAt = order.findIndex((label) => /^Check-(in|out) /.test(label));
  expect(searchAt, order.join(' | ')).toBeGreaterThanOrEqual(0);
  expect(filterAt).toBeGreaterThan(searchAt);
  expect(actionAt).toBeGreaterThan(filterAt);
});
