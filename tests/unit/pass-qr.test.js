// The pass QR: built only from a canonical code, error correction M, quiet zone of 4
// modules. An independent decoder (jsQR, test only) reads back the formatted code from the
// same path the dialog draws. Also the camera capability check. See docs/PASS.md.
const assert = require('node:assert/strict');
const jsQR = require('jsqr');
const { qrForCode, QUIET_ZONE } = require('../../imports/lib/pass-qr');
const { canScanQr } = require('../../imports/lib/scanner-support');

// Paints the path's unit squares ("M{x} {y}h1v1h-1z") into RGBA pixels and decodes them.
const decode = ({ size, path }, scale = 6) => {
  const side = size * scale;
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255);
  const squares = [...path.matchAll(/M(\d+) (\d+)h1v1h-1z/g)];
  squares.forEach(([, x, y]) => {
    for (let dy = 0; dy < scale; dy += 1) {
      for (let dx = 0; dx < scale; dx += 1) {
        const i =
          ((Number(y) * scale + dy) * side + Number(x) * scale + dx) * 4;
        pixels.fill(0, i, i + 3);
      }
    }
  });
  return jsQR(pixels, side, side)?.data;
};

describe('pass QR', () => {
  it('encodes exactly the formatted code, readable by an independent decoder', () => {
    ['7K3M-Q9TD', '0000-0000', 'ZZZZ-ZZZZ'].forEach((code) =>
      assert.equal(decode(qrForCode(code)), code)
    );
  });

  it('includes a quiet zone of 4 light modules on every side', () => {
    const { size, path } = qrForCode('7K3M-Q9TD');
    const coords = [...path.matchAll(/M(\d+) (\d+)/g)].map(([, x, y]) => [
      Number(x),
      Number(y),
    ]);
    assert.equal(QUIET_ZONE, 4);
    coords.forEach(([x, y]) => {
      assert.ok(x >= 4 && y >= 4 && x < size - 4 && y < size - 4);
    });
  });

  it('refuses anything but a formatted canonical code', () => {
    ['7k3m-q9td', '7K3MQ9TD', '<svg>', '7K3M-Q9TU'].forEach((bad) =>
      assert.throws(() => qrForCode(bad), /canonical/)
    );
  });
});

describe('camera capability', () => {
  // A BarcodeDetector stand-in: a constructor with the static format check.
  const detectorWith = (getSupportedFormats, construct = () => {}) => {
    class FakeDetector {
      constructor(options) {
        construct(options);
      }
    }
    FakeDetector.getSupportedFormats = getSupportedFormats;
    return FakeDetector;
  };
  const env = (overrides = {}) => ({
    isSecureContext: true,
    getUserMedia: () => {},
    BarcodeDetector: detectorWith(async () => ['qr_code', 'ean_13']),
    ...overrides,
  });

  it('is offered only with a secure context, getUserMedia and qr_code support', async () => {
    assert.equal(await canScanQr(env()), true);
    assert.equal(await canScanQr(env({ isSecureContext: false })), false);
    assert.equal(await canScanQr(env({ getUserMedia: undefined })), false);
    assert.equal(await canScanQr(env({ BarcodeDetector: undefined })), false);
    const noQr = detectorWith(async () => ['ean_13']);
    assert.equal(await canScanQr(env({ BarcodeDetector: noQr })), false);
  });

  it('is not offered when the format check throws or rejects', async () => {
    const throws = detectorWith(() => {
      throw new Error('x');
    });
    const rejects = detectorWith(() => Promise.reject(new Error('x')));
    assert.equal(await canScanQr(env({ BarcodeDetector: throws })), false);
    assert.equal(await canScanQr(env({ BarcodeDetector: rejects })), false);
  });

  it('is not offered when the constructor throws for qr_code (review 310d51c, N19)', async () => {
    const seen = [];
    const refuses = detectorWith(
      async () => ['qr_code'],
      (options) => {
        seen.push(options);
        throw new TypeError('unsupported');
      }
    );
    assert.equal(await canScanQr(env({ BarcodeDetector: refuses })), false);
    assert.deepEqual(seen, [{ formats: ['qr_code'] }]);
  });
});
