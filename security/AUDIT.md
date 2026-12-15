# npm audit — starter baseline (2026-12-15)

`npm audit` on the untouched Quave starter reports 74 advisories (10 low, 30 moderate, 20 high, 14 critical).

## Production dependencies (`npm audit --omit=dev`): 7

| Package | Severity | Reached through | Assessment |
| --- | --- | --- | --- |
| cipher-base, elliptic, pbkdf2, sha.js | critical | `meteor-node-stubs` (browser polyfills of Node `crypto`) | The app does not import `crypto` on the client, so this code is bundled only if something requires it. Non-breaking fix available (`npm audit fix`). |
| bn.js | moderate | `meteor-node-stubs` | Same as above. |
| @babel/runtime < 7.26.10 | moderate | direct dependency | ReDoS in code generated for named capture groups; the app does not use them. Non-breaking fix available. |

## Development dependencies: 67

ESLint/Quave lint config, `@types/meteor`, commit tooling, PostCSS/Tailwind toolchain. Not shipped to the browser or the server bundle.

## Policy

- `security/audit-baseline.json` lists the high/critical packages present in the starter. `npm run audit` fails on any **new** high/critical package.
- Never run `npm audit fix --force` (it jumps major versions of the starter).
- Before delivery: apply the non-breaking `npm audit fix` for the production list above, re-run the whole gate, then refresh the baseline with `node scripts/check-audit.js --update`.
