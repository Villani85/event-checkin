# npm audit — decisions (2026-12-16)

`npm audit` reports what is installed, development tools included; it is not a statement about the running app. The numbers below were measured on this lockfile.

## Production dependencies (`npm audit --omit=dev`): 0, from 7 in the starter

Fixed without changing major versions, then the whole gate was run again:

- `@babel/runtime` 7.26.0 → 7.29.20 (`npm audit fix --omit=dev`);
- `meteor-node-stubs` 1.2.12 → 1.2.33 (same `^1.2.12` range in `package.json`): removes the `cipher-base`, `pbkdf2`, `sha.js` and `qs` advisories;
- the next `npm install` (adding `qrcode` for the event pass) pruned the stale `elliptic` and `bn.js` copies that the older stubs had left in the lockfile: `@meteorjs/crypto-browserify` in 1.2.33 no longer depends on them.

Production packages added for the event pass, pinned to an exact version: `qrcode` 1.5.4 (draws the QR). `jsqr` 1.4.0 is a development dependency, used only by the unit test that decodes the drawn QR back.

## Development dependencies

ESLint and the Quave lint config, test and commit tooling, the PostCSS/Tailwind toolchain. They run on the developer's machine and are not shipped in the server or browser bundle. They are kept at the versions the starter chose.

## Policy

- `npm run audit` (`scripts/check-audit.js`) compares the report with `security/audit-baseline.json`: it fails on any high or critical advisory that is not in the baseline. Advisories are compared as package + advisory id + severity.
- The baseline was refreshed after the fixes above (47 entries, all in development tools), so it only lists what is still present.
- Never run `npm audit fix --force`: it jumps major versions of the starter. Never refresh the baseline just to turn a new finding green.
- No claim of zero vulnerabilities is made for the whole tree: the 47 baseline entries are in development tools.
