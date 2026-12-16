# Event Check-in — solution

A Meteor 3.3 + React + MongoDB + Tailwind app for event check-ins, built on the challenge's seed data. Pick an event, see who registered, check people in and out (check-out appears 5 seconds after check-in), and follow the live summary: who is in now, grouped by company, and who never arrived. Every open browser updates in real time.

Optional extra, beyond the scope: an **event pass**. Each person gets a QR code and the same short code; at the desk the code is scanned with the camera or typed, and the person is checked in by the same server rules. See [docs/PASS.md](docs/PASS.md).

**Live demo:** https://event-checkin-demo.onrender.com — a shared, disposable demo with no login: anyone with the link can check people in, so the counts may not start at zero. It runs on a free Render instance (the first visit after a quiet spell can take about a minute), returns to the seed data on each restart, and is built from the `render` branch, which adds only a `Dockerfile` and `.dockerignore`. The seed is the one published in Quave's public challenge repository.

## Run

Needs Meteor 3.3 (see [Machine Setup](#machine-setup) below).

```bash
meteor npm i && meteor npm start     # http://localhost:3000
```

## Key decisions

- **Rules live on the server.** Hiding the check-out button for 5 s is only the UI; the server accepts a check-out only when `checkInAt <= now - 5000` on the server clock.
- **One atomic conditional update per action**, never read-then-write: the precondition is in the update's selector, so two simultaneous clicks change the person once.
- **Each visit has a server-generated `visitId`.** Check-out targets that visit, check-in names the visit it expects to replace: late, repeated or replayed requests are harmless no-ops. Re-entry after check-out is allowed.
- **Server time, not the browser's.** The client samples `time.now()` and adds `performance.now()` elapsed time; only the answer to the latest request counts.
- **Minimal data and validated input.** Publications send only the fields the UI needs; methods `check()` every argument (id strings, validated pass codes, or `null` when there is no previous visit; never objects, so no Mongo operators). The challenge does not ask for accounts, so this local demo has no login: anyone who opens it can check people in. Field filtering is data minimisation, not access control.
- **No mixing of events.** The list reads Minimongo with a local `{ communityId }` selector and shows nothing until the new subscription is ready.

- **The pass reuses the check-in rule.** It is resolved first, then redeemed with the visit it expects to replace, so a replayed or resent request changes nothing. It is a convenience identifier, not authentication.

Details, data model and every edge-case decision: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Tests and quality gate

| Command                       | What it checks                                                                                                                                                                                                                                    |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `meteor npm run quality:fast` | Node 20 engine ranges of the locked packages, ESLint (0 warnings), Prettier, duplication < 3%, 145 unit tests; coverage of the pure logic (`*.service.js`, `*.validation.js`, `imports/lib`): 585 of 585 lines                                     |
| `meteor npm run test:meteor`  | 47 Meteor integration tests on a real MongoDB: ten concurrent check-ins with one winner, the 5 s rule, replayed and late requests, input validation, publication fields, seed data; the pass methods, including the rate limit through real DDP connections                                                                |
| `meteor npm run test:e2e`     | 51 Playwright results in Chromium (one warm-up, then desktop and mobile; two-browser, clock, event-switch and pass cases on desktop only): real time across two browsers, reconnect, server-clock timing, rapid event switching, axe accessibility and keyboard order; the pass with held method answers, a fake camera and a printed PDF |
| `meteor npm run ci`           | All of the above on a clean clone of the current commit, plus a secrets scan and `npm audit` (fails on new high/critical advisories; see [security/AUDIT.md](security/AUDIT.md))                                                                  |

**Prerequisites:** `npx playwright install chromium` once; [gitleaks](https://github.com/gitleaks/gitleaks) on the PATH for the secrets scan (`npm run secrets` and `ci`).

**Test database: its contents are erased.** `test:meteor`, `test:e2e` and `ci` refuse to run without `TEST_MONGO_URL`, a local database whose name ends in `_test`. The integration tests delete and reseed it; the browser tests run the app on it, never on the app's own database or an inherited `MONGO_URL`. The scripts check the address, not what the database holds: point it only at a disposable database, such as the one below. Stop the app before `ci` (it needs ports 3000, 3001 and 3100) and run one test command at a time.

```bash
meteor npm run test:mongo        # own terminal: disposable MongoDB on 127.0.0.1:27018, Ctrl+C to stop
```

```bash
# bash / zsh
export TEST_MONGO_URL=mongodb://127.0.0.1:27018/quave_test
meteor npm run ci
```

```powershell
# PowerShell (on Windows use PowerShell or cmd: from Git Bash `meteor test --once` does not exit)
$env:TEST_MONGO_URL = 'mongodb://127.0.0.1:27018/quave_test'
meteor npm run ci
```

Limits enforced by ESLint on source files (blank lines and comments not counted): files ≤ 300 lines, React component files ≤ 150, functions ≤ 40 lines, complexity ≤ 10, depth ≤ 3, ≤ 4 parameters. Test files allow 150-line functions (a `describe` holds a suite); the seed file is exempt. No rule is disabled inline.

## How I used AI

Claude Code wrote the code under my direction. A second model (GPT) reviewed the architecture and each feature independently and returned GO or NO GO; NO GO findings were fixed and reviewed again. Tests were written before the code they cover. The whole gate above passed on the final commit (`meteor npm run ci` on a clean clone); git hooks run lint, formatting and the secrets scan on each commit and the fast gate on push. I have read, questioned and can explain the code.

---

# Quave Code Challenge

Want to join Quave as a developer? 

Great! Read this document and submit your solution.

We hire full stack developers only, so you must be comfortable with both front-end and back-end development.

Good luck!

> Not sure if we have open positions right now? Check our [Join repository](https://github.com/quavedev/join/issues/).

# Submission

## Getting Started

First, you'll need to create your own copy of the challenge repository. We use GitHub Classroom to manage submissions, which automatically creates a private repository for you to work in.

Click this [GitHub Classroom assignment link](https://classroom.github.com/a/tPo4AdKE) to create your repository. If this is your first time using GitHub Classroom, you'll need to authorize it to access your GitHub account. Once authorized, GitHub Classroom will create a new private repository containing the challenge starter code.

This repository is where you'll make all your changes and submit your final solution. Unlike regular GitHub forks, this gives you a private workspace that only you and the Quave team can access.

## Review

Ready for review? Fill out this [form](https://forms.gle/m2FTwSG8bcMfhS3JA).

You will provide a link to your solution repository in the form and also a cover letter. In the letter you should explain why you're a great fit and what you'll bring to Quave

## Feedback

We'll give you feedback based on the position description. Check the timeline section in the job posting for feedback deadlines.

# Code Stack and Environment

## Introduction

At Quave, we use Meteor.js for many clients, projects, and products.

Meteor.js is a full-stack JavaScript platform that lets you build modern web and mobile apps with a single JavaScript codebase.

Under the hood, Meteor.js runs on Node.js server-side, and we typically use React client-side (though Vue, Angular, Svelte, etc. also work with Meteor).

Meteor.js comes with many useful core packages and Quave packages for common features like:
- Authentication
- Jobs
- Migrations
- Collections
- Email
- And more

It's great for real-time apps, using WebSockets and DDP (Distributed Data Protocol) to sync data between client and server. All this works smoothly thanks to deep MongoDB integration.

While this challenge uses Meteor.js, you can use other technologies if you prefer, with some restrictions.

## Required Stack

We want to see your Javascript and React skills.

You can either:
1. Use our Meteor.js setup (recommended to save time)
2. Build the app with your preferred JavaScript runtime (Node.js, Bun, or Deno) and React

Both approaches must:
- Use the same database structure and seed data
  - In case you are not using Meteor embedded MongoDB you can assume we will have a proper instalation of MongoDB 7 running on 27017.
- Use Tailwind for styling
- Work with `npm i && npm start`
- Be compatible with Node.js 20

## Machine Setup

1. Install Node.js
   - Use [nvm](https://github.com/nvm-sh/nvm#installing-and-updating)
2. Install [Meteor](https://docs.meteor.com/install.html)

New to Meteor? Try this [tutorial](https://react-tutorial.meteor.com).

> This project uses Meteor 3 with Node.js 20.
>
> Reference: https://docs.meteor.com

## Install Dependencies

```bash
meteor npm install
```

## Run the App

```bash
meteor npm start
```

# Scope

## Requirements

Build a mini-app for event check-ins. The home page needs:

1. Event selector showing event names from the `communities` collection
   - Default text: "Select an event"

2. List of registered people from the `people` collection showing:
   - Full name (first + last name)
   - Company name
   - Title
   - Check-in date (MM/DD/YYYY, HH:mm or N/A)
   - Check-out date (MM/DD/YYYY, HH:mm or N/A)
   - "Check-in {person name}" button
   - "Check-out {person name}" button (shows 5 seconds after check-in)

3. Event summary showing:
   - Current attendee count
   - Company breakdown of current attendees
   - Number of people not checked in

The page must update in real-time without refreshing.

## Implementation Rules

1. Use:
   - JavaScript server-side (Node.js, Bun, or Deno)
   - React for views
   - MongoDB for data
   - TailwindCSS for styling

2. App must:
   - Start with `meteor npm i && meteor npm start`
   - Run on port `3000`
   - Use the provided `initial-data.js` seed data

# AI Tools

You can use AI tools to generate code, but you must:
1. Understand all generated code
2. Explain why it's the best solution
3. Answer any related questions in the interview

Not understanding your code = disqualification.

# Note

We won't answer questions about this challenge to ensure fair evaluation.
