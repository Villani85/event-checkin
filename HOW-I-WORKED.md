# How this was built

A test of working with AI coding agents the way a reviewer should: the AI writes, nothing is accepted until it is proven.

## Method

1. **Test first.** Every rule (5-second check-out, one winner among simultaneous clicks, no mixing of events, replayed requests are harmless) got a failing test before the code that makes it pass.
2. **Small commits, green gate.** Each commit passes `meteor npm run ci` on a clean clone: lint with 0 warnings, unit tests with full coverage of the pure logic, integration tests on a real MongoDB, Playwright in two browsers, secrets scan, `npm audit`.
3. **Independent review.** A second AI model reviewed each step as an adversary and had to give a GO before the next one; open findings were fixed and re-run, not argued away.
4. **Server is the source of truth.** Anything the UI hides (like the check-out button for 5 s) is also enforced on the server, and tested there.

## Result

| Gate | Count |
| --- | --- |
| Unit tests | 145 |
| Pure-logic coverage | 585 / 585 lines |
| Integration tests (real MongoDB) | 47 |
| Playwright results (desktop + mobile) | 51 |

Run it and the tests: see [README.md](README.md). Design decisions: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).
