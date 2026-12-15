// The real clock hooks in a real browser, with time.now() answers held back and released in
// any order (review 0a05508, B1). Meteor.callAsync is wrapped only for 'time.now'; every
// other call reaches the server. setTimeout/clearTimeout are observed, not replaced.
// Short fixed pauses only prove that something does NOT appear; each is commented.
const { test, expect } = require('@playwright/test');
const h = require('./helpers');

const EVENT = 'I love code';
const STATUS = 'header [role=status]';

// Holds every time.now() answer until the test releases it; records timers.
const holdServerTime = (page) =>
  page.evaluate(() => {
    const meteor = window.Meteor;
    const call = meteor.callAsync.bind(meteor);
    const held = [];
    const timers = { set: [], cleared: [] };
    const set = window.setTimeout.bind(window);
    const clear = window.clearTimeout.bind(window);
    window.setTimeout = (fn, ms, ...rest) => {
      const id = set(fn, ms, ...rest);
      timers.set.push({ id, ms });
      return id;
    };
    window.clearTimeout = (id) => {
      timers.cleared.push(id);
      clear(id);
    };
    meteor.callAsync = (name, ...args) =>
      name === 'time.now'
        ? new Promise((resolve, reject) => {
            held.push({ resolve, reject });
          })
        : call(name, ...args);
    window.heldClock = { held, timers };
  });

const heldCount = (page) => page.evaluate(() => window.heldClock.held.length);
const answer = (page, index, serverMs) =>
  page.evaluate(
    ([i, ms]) => window.heldClock.held[i].resolve(new Date(ms)),
    [index, serverMs]
  );
const fail = (page, index) =>
  page.evaluate(
    (i) => window.heldClock.held[i].reject(new Error('down')),
    index
  );

// A reconnect asks the server time again: returns the index of that held request.
const reconnect = async (page) => {
  const before = await heldCount(page);
  await page.evaluate(() => window.Meteor.disconnect());
  await expect(page.locator(STATUS)).toHaveText(/Reconnecting/);
  await page.evaluate(() => window.Meteor.reconnect());
  await expect(page.locator(STATUS)).toHaveText(/Live/);
  await expect.poll(() => heldCount(page)).toBe(before + 1);
  return before;
};

// Opens the event, holds the clock, checks a person in; returns the row and check-in time.
const checkedIn = async (page, pick) => {
  await h.openEvent(page, EVENT);
  const name = await h.neverCheckedIn(page, pick);
  const row = await h.showPerson(page, name);
  await holdServerTime(page);
  const checkInMs = await page.evaluate(() => Date.now());
  await row.getByRole('button', { name: `Check-in ${name}` }).click();
  await expect(row).toContainText(h.DATE);
  const checkOut = row.getByRole('button', { name: `Check-out ${name}` });
  return { name, row, checkOut, checkInMs };
};

const MINUTE = 60_000;

test('late answers to old clock requests never reveal or hide check-out', async ({
  page,
}) => {
  const { checkOut, checkInMs } = await checkedIn(page, 5);
  const first = await reconnect(page);
  const second = await reconnect(page);
  await answer(page, first, checkInMs + MINUTE);
  await page.waitForTimeout(700); // would be visible by now if the old answer counted
  await expect(checkOut).toBeHidden();
  await answer(page, second, checkInMs + MINUTE);
  await expect(checkOut).toBeVisible();

  const third = await reconnect(page);
  const fourth = await reconnect(page);
  await answer(page, fourth, checkInMs + MINUTE);
  await expect(checkOut).toBeVisible();
  await fail(page, third);
  await page.waitForTimeout(700); // an old failure must not hide it or offer a retry
  await expect(checkOut).toBeVisible();
  await expect(page.getByRole('button', { name: /retry/ })).toHaveCount(0);

  await page.evaluate(() => window.Meteor.disconnect());
  await expect(checkOut).toBeHidden(); // no usable sample while disconnected
  await page.evaluate(() => window.Meteor.reconnect());
});

test('a refused check-out hides the button, a failed resync offers retry, retry re-arms', async ({
  page,
}) => {
  const { row, checkOut, checkInMs } = await checkedIn(page, 6);
  const first = await reconnect(page);
  await answer(page, first, checkInMs + MINUTE); // wrong: says 60 s have passed
  await expect(checkOut).toBeVisible();
  await checkOut.click(); // the server refuses: less than 5 s have really passed
  await expect(row.getByRole('status')).toContainText(
    'Attendance already changed'
  );
  await expect(checkOut).toBeHidden();
  await expect.poll(() => heldCount(page)).toBe(first + 2);
  await fail(page, first + 1);
  const retry = row.getByRole('button', { name: /retry/ });
  await expect(retry).toBeVisible();
  await expect(checkOut).toBeHidden();
  await retry.click();
  await expect.poll(() => heldCount(page)).toBe(first + 3);
  const answeredAt = await page.evaluate(() => Date.now());
  await answer(page, first + 2, checkInMs + 3000); // 2 s left on the server clock
  await page.waitForTimeout(1000); // still inside the 2 s left
  await expect(checkOut).toBeHidden();
  await expect(checkOut).toBeVisible({ timeout: 3000 });
  const waited = (await page.evaluate(() => Date.now())) - answeredAt;
  expect(waited).toBeGreaterThan(1500);
});

// Id of the first timer set since `from` with a delay in (min, max]; waits for it.
const timerSince = async (page, from, min, max) => {
  const find = () =>
    page.evaluate(
      ([start, low, high]) =>
        window.heldClock.timers.set
          .slice(start)
          .find(({ ms }) => ms > low && ms <= high)?.id ?? null,
      [from, min, max]
    );
  await expect.poll(find).not.toBeNull();
  return find();
};
const timersSoFar = (page) =>
  page.evaluate(() => window.heldClock.timers.set.length);
const cleared = (page) => page.evaluate(() => window.heldClock.timers.cleared);

test('a new sample or leaving the event cancels the pending check-out timer', async ({
  page,
}) => {
  const { checkInMs } = await checkedIn(page, 7);
  const first = await reconnect(page);
  let from = await timersSoFar(page);
  await answer(page, first, checkInMs + 2000); // about 3 s left (server check-in is a few ms after ours)
  const armed = await timerSince(page, from, 2000, 3500);
  const second = await reconnect(page); // a new request drops the sample
  await expect.poll(() => cleared(page)).toContain(armed);

  from = await timersSoFar(page);
  await answer(page, second, checkInMs + 2500); // 2.5 s left: a new timer
  const reArmed = await timerSince(page, from, 1500, 3000);
  await h.eventSelect(page).selectOption({ label: 'Challenge' }); // the row unmounts
  await expect.poll(() => cleared(page)).toContain(reArmed);
});
