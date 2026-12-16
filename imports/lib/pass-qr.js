// QR of a pass, drawn by the dialog as one SVG path of unit squares. Only a formatted
// canonical code (XXXX-XXXX, Crockford alphabet) is accepted, so nothing else can reach
// the SVG. Error correction M; a light quiet zone of 4 modules on every side.
const QRCode = require('qrcode');

const QUIET_ZONE = 4;
const FORMATTED = /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/;

const qrForCode = (code) => {
  if (!FORMATTED.test(code)) throw new Error('not a canonical pass code');
  const { modules } = QRCode.create(code, { errorCorrectionLevel: 'M' });
  const squares = [];
  for (let row = 0; row < modules.size; row += 1) {
    for (let col = 0; col < modules.size; col += 1) {
      if (modules.get(row, col)) {
        squares.push(`M${col + QUIET_ZONE} ${row + QUIET_ZONE}h1v1h-1z`);
      }
    }
  }
  return { size: modules.size + 2 * QUIET_ZONE, path: squares.join('') };
};

module.exports = { qrForCode, QUIET_ZONE };
