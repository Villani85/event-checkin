# npm audit — decisions (2026-12-16)

`npm audit` reports what is installed, development tools included; it is not a statement about the running app. The numbers below were measured on this lockfile.

## Production dependencies (`npm audit --omit=dev`): 2 left, from 7 in the starter

Fixed without changing major versions, then the whole gate was run again:

- `@babel/runtime` 7.26.0 → 7.29.20 (`npm audit fix --omit=dev`);
- `meteor-node-stubs` 1.2.12 → 1.2.33 (same `^1.2.12` range in `package.json`): removes the `cipher-base`, `pbkdf2`, `sha.js` and `qs` advisories.

Left, both inside `meteor-node-stubs` (browser polyfills of Node core modules, bundled with that package, so npm cannot replace them):

| Package    | Severity | Why it stays                                                                                                                                                                                                                                                                                  |
| ---------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `elliptic` | critical | No fixed version exists (affected range `*`). It is part of the `crypto` polyfill, which reaches the browser bundle only if client code imports `crypto`; this app's client does not (checked: the built browser bundle, `.meteor/local/build/programs/web.browser`, contains no `elliptic`). |
| `bn.js`    | moderate | Copies nested inside the latest `meteor-node-stubs`; same reach as above.                                                                                                                                                                                                                     |

## Development dependencies

ESLint and the Quave lint config, test and commit tooling, the PostCSS/Tailwind toolchain. They run on the developer's machine and are not shipped in the server or browser bundle. They are kept at the versions the starter chose.

## Policy

- `npm run audit` (`scripts/check-audit.js`) compares the report with `security/audit-baseline.json`: it fails on any high or critical advisory that is not in the baseline. Advisories are compared as package + advisory id + severity.
- The baseline was refreshed after the fixes above (48 entries), so it only lists what is still present.
- Never run `npm audit fix --force`: it jumps major versions of the starter. Never refresh the baseline just to turn a new finding green.
- No claim of zero vulnerabilities is made.
