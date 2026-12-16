# Optional feature — event pass (QR code or typed code)

An addition beyond the challenge scope. The mandatory app works the same with or without it.

## What it does

- Each row has a **Pass** button. It opens the person's pass: event, name, a QR code and the same code as text (`7K3M-Q9TD`), with **Print** (one page, ticket only, black on white).
- Above the attendee filters, **Pass code**: type the code, or **Scan QR** with the device camera where the browser supports it (secure context, `getUserMedia`, `BarcodeDetector` with `qr_code`). Where the browser cannot scan, typing the code is the way in.
- A valid code checks that person in to the **selected** event, with the same rules as the Check-in button. The result is one status line: checked in, already checked in, unknown code, invalid code, too many attempts, or an honest "result unknown" when the connection drops after the request was sent.

The pass is a **convenience identifier, not authentication**: in this open demo anyone can issue a pass and check anyone in, as with the buttons. The code is not published with the attendee list, not kept in browser storage (only in the open form and dialog) and never written to the server log, but it is not a secret.

## Code

8 symbols of Crockford base32 (`0-9 A-Z` without `I L O U`, about 10^12 values), drawn on the server with `crypto.randomInt`. Input accepts lower case, spaces, hyphens and the look-alikes `O`→`0`, `I`/`L`→`1`. Stored once per person as `passCode` (never overwritten, never `null`), with a unique partial index.

## Server (`imports/api/pass/`)

- `pass.issue(personId)` → `{ code }`: one conditional update; on a collision with another person's code it draws again (5 attempts); reopening a pass returns the same code.
- Check-in is two calls, so a replay can never open a second visit:
  1. `pass.resolve(eventId, code)` reads the person in the selected event: unknown, already in, or ready together with the visit it would replace (`expectedPreviousVisitId`).
  2. `pass.redeem(eventId, code, expectedPreviousVisitId)` runs the attendance `checkInUpdate`: the same atomic conditional update, never read-then-write. A retried or resent redeem finds the visit changed and changes nothing.
- Errors say on which side of the write they happened: `pass-failed` (no attendance write; for `pass.issue`, a code may already be saved and is returned on the next try), `pass-outcome-unknown` (the write may have happened), `pass-unavailable` (index not ready; check-in and check-out keep working). Database errors are rethrown without driver text.
- `ddp-rate-limiter`: at most 10 calls per method per connection every 10 s. This slows guessing from one connection; it is not brute-force protection.

## Client

- `imports/lib/pass-flow.js` holds the submission rules, without React:
  - one submission at a time, shared by typing and scanning;
  - a lost connection or an event change while resolving drops the answer, so no redeem is sent;
  - a connection lost after redeem was sent shows "result unknown", never a success or a failure it cannot know.
- `imports/lib/qr-scan-session.js`: one camera session. Every way out stops every track: Stop, Esc, an error, going offline, a detection. A stream or a detection that arrives after close is ignored.
- `imports/lib/pass-qr.js`: the QR is drawn as an SVG path, by `qrcode` 1.5.4 pinned, from the canonical code only.
- React wiring: `ui/hooks/usePassFlow.js`, `usePassCheckIn.js`, `usePassIssue.js`, `useQrScanner.js`, `useCanScan.js`. Components: `ui/components/PassCheckIn.js`, `PassDialog.js`, `PassScanner.js`, `ModalDialog.js`.
- Both dialogs are native `<dialog>` opened as modals, and focus returns to where it was.

## Tests

| Level       | Files                                                                                                   | Main cases                                                                                                                                                                                                                                                 |
| ----------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit        | `tests/unit/pass.service.test.js`, `pass-flow.test.js`, `pass-qr.test.js`, `qr-scan-session.test.js`    | alphabet and input rules; single flight, lost connection, uncertain redeem; the drawn QR decoded back (jsQR, test only); camera lifecycle with late streams and detections                                                                                 |
| Integration | `imports/tests/pass.test.js`, `pass-redeem.test.js`, `pass-rate-limit.test.js`, `pass-failures.test.js` | one code per person, collisions, concurrent issues; first visit, re-entry, replay after check-out, ten concurrent redeems → one change; errors before and after the write; rate limit through real DDP connections; code never published                   |
| Browser     | `tests/e2e/pass.spec.js`, `pass-scan.spec.js`, `pass-states.spec.js`, `pass-edges.spec.js` (desktop)    | typed check-in seen live in a second browser; lost answers with held method calls (zero redeem); a detection right after Stop or Esc submits nothing; fake camera failures; print gives one PDF page; axe on both dialogs; no overflow from 360 to 1440 px |

The camera in the browser tests is a canvas stream with a fake `BarcodeDetector`, because Chromium on Windows has none. A scan with a real camera and the legibility of a printed pass are not covered by automated tests.
