// Shared steps for the pass browser tests: open a client, read a person's pass, type a code,
// hold chosen method answers, and a fake camera (Chromium on Windows has no BarcodeDetector).
const { expect } = require('@playwright/test');
const h = require('./helpers');

const EVENT = 'I love code';
const OTHER_EVENT = 'Great Code';
const STATUS = '#pass-status';

const open = async (browser) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  const errors = h.watchErrors(page);
  await h.openEvent(page, EVENT);
  return { context, page, errors };
};

// Opens the person's pass and returns the formatted code.
const passOf = async (page, name) => {
  const row = await h.showPerson(page, name);
  await row.getByRole('button', { name: `Pass ${name}` }).click();
  const dialog = page.getByRole('dialog', { name: `Pass for ${name}` });
  await expect(
    dialog.getByRole('img', { name: /QR code of pass/ })
  ).toBeVisible();
  const code = (await dialog.locator('p.font-mono').innerText()).trim();
  return { row, dialog, code };
};

const typeCode = async (page, code) => {
  await page.getByLabel('Pass code').fill(code);
  await page.getByRole('button', { name: 'Check in', exact: true }).click();
};

// Wraps Meteor.callAsync in the page: counts pass.* calls and holds the chosen methods.
// 'before': the call reaches the server only on release (a lost request).
// 'resend': the call reaches the server at once; on release the same call is sent again
// and its answer is the one the app sees (Meteor resending a redeem after a lost answer).
// 'after': the call reaches the server at once and only its answer is held (counted in
// held once the server has answered).
// Any mode but 'after': release(page, i, 'error-code') makes the app see that server error.
const holdMethods = (page, modes) =>
  page.evaluate((held) => {
    const meteor = window.Meteor;
    // Wrap the original once: calling holdMethods again replaces the modes, not stacks them.
    window.realCallAsync ??= meteor.callAsync.bind(meteor);
    const call = window.realCallAsync;
    window.passCalls = [];
    window.held = [];
    meteor.callAsync = (method, ...args) => {
      if (method.startsWith('pass.')) window.passCalls.push([method, ...args]);
      const mode = held[method];
      if (!mode) return call(method, ...args);
      if (mode === 'after') {
        const answer = call(method, ...args);
        return new Promise((resolve, reject) => {
          answer.then(
            (value) => window.held.push(() => resolve(value)),
            (error) => window.held.push(() => reject(error))
          );
        });
      }
      if (mode === 'resend') call(method, ...args);
      return new Promise((resolve, reject) => {
        window.held.push((error) =>
          error
            ? reject(Object.assign(new Error(error), { error }))
            : call(method, ...args).then(resolve, reject)
        );
      });
    };
  }, modes);
const heldCount = (page, n) =>
  expect.poll(() => page.evaluate(() => window.held.length)).toBe(n);
const release = (page, index, error = null) =>
  page.evaluate(([i, e]) => window.held[i](e), [index, error]);
const callsOf = (page, method) =>
  page.evaluate(
    (m) => window.passCalls.filter(([c]) => c === m).length,
    method
  );
// Every pass call with its exact arguments.
const passCalls = (page) => page.evaluate(() => window.passCalls);

// Fake camera and detector (detect: a code, null for nothing, 'REJECT' or 'HOLD') (Chromium on Windows has no BarcodeDetector): the stream is a
// real canvas capture, so track.stop() and readyState are real.
// acquire: undefined (camera at once), 'NotFoundError' (no camera), 'SYNC' (getUserMedia
// throws synchronously) or 'HOLD' (the stream arrives on window.releaseCamera()).
const fakeCamera = (page, { detect, deny = false, acquire }) =>
  page.addInitScript(
    ([value, denied, how]) => {
      window.cameraTracks = [];
      const stream = () => {
        const canvas = document.createElement('canvas');
        canvas.getContext('2d').fillRect(0, 0, 10, 10);
        const media = canvas.captureStream(5);
        window.cameraTracks.push(...media.getTracks());
        return media;
      };
      navigator.mediaDevices.getUserMedia = () => {
        if (how === 'SYNC') throw new TypeError('camera API broke');
        if (denied)
          return Promise.reject(new DOMException('x', 'NotAllowedError'));
        if (how === 'NotFoundError') {
          return Promise.reject(new DOMException('x', 'NotFoundError'));
        }
        if (how !== 'HOLD') return Promise.resolve(stream());
        return new Promise((resolve) => {
          window.releaseCamera = () => resolve(stream());
        });
      };
      // A constructor that returns an object, as `new BarcodeDetector()` expects.
      window.BarcodeDetector = function FakeDetector() {
        return {
          detect: async () => {
            if (value === 'REJECT') throw new Error('detector broke');
            // 'HOLD': the detection stays pending until window.releaseDetect(code).
            if (value === 'HOLD') {
              return new Promise((resolve) => {
                window.releaseDetect = (code) =>
                  resolve([{ rawValue: code, format: 'qr_code' }]);
              });
            }
            return value ? [{ rawValue: value, format: 'qr_code' }] : [];
          },
        };
      };
      window.BarcodeDetector.getSupportedFormats = async () => ['qr_code'];
    },
    [detect, deny, acquire]
  );
const liveTracks = (page) =>
  page.evaluate(
    () => window.cameraTracks.filter((t) => t.readyState === 'live').length
  );

module.exports = {
  ...{ EVENT, OTHER_EVENT, STATUS, h },
  ...{ open, passOf, typeCode },
  ...{ holdMethods, heldCount, release, callsOf, passCalls },
  ...{ fakeCamera, liveTracks },
};
