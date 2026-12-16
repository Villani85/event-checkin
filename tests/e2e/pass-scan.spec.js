// Scanning a pass with a fake camera and detector: a detected code checks in; detector
// failure, permission denied and a lost connection close the camera (every track ended) and
// bring the keyboard back; axe on the scanner dialog. Desktop only.
const { test, expect } = require('@playwright/test');
const { AxeBuilder } = require('@axe-core/playwright');
const p = require('./pass-helpers');

const { EVENT, STATUS, h, passOf, fakeCamera, liveTracks } = p;

test('scan: a detected code checks in and the camera is released', async ({
  page,
}) => {
  await h.openEvent(page, EVENT);
  const name = await h.neverCheckedIn(page, 13);
  const { dialog, code } = await passOf(page, name);
  await dialog.getByRole('button', { name: 'Close' }).click();
  await fakeCamera(page, { detect: code });
  await h.openEvent(page, EVENT);
  await page.getByRole('button', { name: 'Scan QR' }).click();
  await expect(page.locator(STATUS)).toHaveText(`Checked in ${name}.`);
  await expect(page.getByRole('dialog', { name: 'Scan a pass' })).toHaveCount(
    0
  );
  expect(await liveTracks(page)).toBe(0);
});

[
  [{ detect: 'REJECT' }, 'Could not read the camera. Type the code instead.'],
  [{ deny: true }, 'Camera permission denied. Type the code instead.'],
].forEach(([options, message]) => {
  test(`scan failure (${message.split('.')[0]}): camera off, back to the field`, async ({
    page,
  }) => {
    await fakeCamera(page, { detect: null, ...options });
    await h.openEvent(page, EVENT);
    await page.getByRole('button', { name: 'Scan QR' }).click();
    const scanner = page.getByRole('dialog', { name: 'Scan a pass' });
    await expect(scanner.getByRole('status')).toHaveText(message);
    expect(await liveTracks(page)).toBe(0);
    await scanner
      .getByRole('button', { name: 'Type the code instead' })
      .click();
    await expect(scanner).toHaveCount(0);
    await expect(page.getByLabel('Pass code')).toBeFocused();
    await expect(page.locator(STATUS)).toHaveText(message);
  });
});

test('connection lost while scanning: camera off, no submission, axe clean', async ({
  page,
}) => {
  await fakeCamera(page, { detect: null });
  await h.openEvent(page, EVENT);
  await page.getByRole('button', { name: 'Scan QR' }).click();
  const scanner = page.getByRole('dialog', { name: 'Scan a pass' });
  await expect(scanner.getByRole('status')).toHaveText(
    'Point the camera at the QR code.'
  );
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    violations.filter((v) => ['serious', 'critical'].includes(v.impact))
  ).toEqual([]);
  await page.evaluate(() => window.Meteor.disconnect());
  await expect(scanner).toHaveCount(0);
  expect(await liveTracks(page)).toBe(0);
  await expect(page.getByLabel('Pass code')).toBeDisabled();
  await expect(page.locator(STATUS)).toBeFocused();
  await expect(page.locator(STATUS)).toHaveText(
    'Offline: pass check-in is paused.'
  );
  await page.evaluate(() => window.Meteor.reconnect());
  await expect(page.getByLabel('Pass code')).toBeEnabled();
});

// B11 (review 310d51c): a detection that completes after the operator closed the scanner,
// before the dialog's close event reaches React, must submit nothing.
[
  [
    'Stop',
    (code) => {
      document.querySelector('dialog[open] button').click();
      window.releaseDetect(code);
    },
  ],
  [
    'Esc',
    (code) => {
      const dialog = document.querySelector('dialog[open]');
      if (dialog.dispatchEvent(new Event('cancel', { cancelable: true }))) {
        dialog.close();
      }
      window.releaseDetect(code);
    },
  ],
].forEach(([how, closeThenDetect]) => {
  test(`a code detected right after ${how} submits nothing`, async ({
    page,
  }) => {
    await h.openEvent(page, EVENT);
    const name = await h.neverCheckedIn(page, 17);
    const { dialog, code } = await passOf(page, name);
    await dialog.getByRole('button', { name: 'Close' }).click();
    await fakeCamera(page, { detect: 'HOLD' });
    await h.openEvent(page, EVENT);
    await p.holdMethods(page, {});
    await page.getByRole('button', { name: 'Scan QR' }).click();
    await expect
      .poll(() => page.evaluate(() => Boolean(window.releaseDetect)))
      .toBe(true);
    await page.evaluate(closeThenDetect, code);
    await expect(page.getByRole('dialog', { name: 'Scan a pass' })).toHaveCount(
      0
    );
    await page.waitForTimeout(1_000); // proves that nothing is sent afterwards
    expect(await p.callsOf(page, 'pass.resolve')).toBe(0);
    expect(await liveTracks(page)).toBe(0);
    await expect(page.getByLabel('Pass code')).toBeFocused();
    await expect(page.getByLabel('Pass code')).toHaveValue('');
    const row = await h.showPerson(page, name);
    await expect(row.getByText(h.DATE)).toHaveCount(0);
  });
});
