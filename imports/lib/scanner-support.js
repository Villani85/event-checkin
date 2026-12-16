// Whether the browser can scan a QR code with the camera: secure context, getUserMedia, and
// a BarcodeDetector that lists qr_code and can be built for it. Any failure of the check means "no": typing the
// code always works. The browser objects are passed in, so the rule is unit-tested.
const canScanQr = async ({
  isSecureContext,
  getUserMedia,
  BarcodeDetector,
}) => {
  if (
    !isSecureContext ||
    typeof getUserMedia !== 'function' ||
    !BarcodeDetector
  ) {
    return false;
  }
  try {
    const formats = await BarcodeDetector.getSupportedFormats();
    if (!Array.isArray(formats) || !formats.includes('qr_code')) return false;
    // The scanner builds it the same way; a constructor that throws means no scanner.
    const probe = new BarcodeDetector({ formats: ['qr_code'] });
    return Boolean(probe);
  } catch {
    return false;
  }
};

module.exports = { canScanQr };
