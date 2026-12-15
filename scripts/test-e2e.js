// Browser tests with a guard: Playwright pipes the app log (webServer stdout/stderr), and
// a dev server restart during the run fails the gate. A restart makes pages load half a
// bundle (503 from Meteor's proxy) and shows up only as a random blank page, so it must
// never pass silently (measured 15/12: a new test-output folder in the project root).
// Each stream is scanned with the tail of its previous chunk, so a line split across
// chunks is still seen (review 91ea18d). CI=1 makes Playwright start its own server: a
// reused server's log is not captured, so a reused run could not be certified.
const { spawn } = require('node:child_process');

const RESTART = /Server modified -- restarting|Meteor server restarted/;
const TAIL = 64; // longer than any restart message
let restarted = false;

const run = spawn('npx', ['playwright', 'test', ...process.argv.slice(2)], {
  shell: true,
  stdio: ['inherit', 'pipe', 'pipe'],
  env: { ...process.env, CI: '1' },
});

const watch = (source, target) => {
  let tail = '';
  source.on('data', (chunk) => {
    const text = tail + String(chunk);
    if (RESTART.test(text)) restarted = true;
    tail = text.slice(-TAIL);
    target.write(chunk);
  });
};
watch(run.stdout, process.stdout);
watch(run.stderr, process.stderr);

run.on('close', (code) => {
  if (restarted) {
    console.error(
      'E2E: FAIL - the app restarted during the browser tests (see [WebServer] lines).'
    );
    process.exit(1);
  }
  process.exit(code ?? 1);
});
