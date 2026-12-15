// Free local CI: clones the current commit into a clean folder, installs from scratch
// and runs the whole quality gate there, like a CI runner would.
// Usage: meteor npm run ci            (result also written to reports/ci-local.txt)
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { isPortFree } = require('./lib/ports');
const { testMongoUrlFrom, ciEnv } = require('./lib/test-mongo');

// Checked before anything starts: the integration tests need the dedicated, caller-managed
// test database (TEST_MONGO_URL, a local *_test database; see README.md).
const testMongo = testMongoUrlFrom(process.env);
if (!testMongo.ok) {
  console.error(`CI: FAIL - ${testMongo.message}`);
  process.exit(1);
}

const root = path.resolve(__dirname, '..');
const base = process.env.CI_LOCAL_DIR || os.tmpdir();
const work = fs.mkdtempSync(path.join(base, 'ci-local-'));
const log = [];

// Isolation: CI=true stops Playwright from reusing a server already on port 3000, and
// inherited app Mongo URLs are dropped: the app started by the browser tests uses Meteor's
// own development database, the integration tests use only TEST_MONGO_URL.
const env = ciEnv(process.env, testMongo.url);

const PORTS = [3000, 3001, 3100];
const busy = PORTS.filter((port) => !isPortFree(port));
if (busy.length) {
  console.error(
    `CI: FAIL - ports already in use: ${busy.join(', ')}. Stop the running app first.`
  );
  process.exit(1);
}

const step = (name, cmd, args, cwd = work) => {
  const started = Date.now();
  const run = spawnSync(cmd, args, {
    cwd,
    stdio: 'inherit',
    shell: true,
    env,
  });
  const seconds = Math.round((Date.now() - started) / 1000);
  const ok = run.status === 0;
  log.push(`${ok ? 'PASS' : 'FAIL'}  ${name}  (${seconds}s)`);
  return ok;
};

const sha = spawnSync('git', ['rev-parse', 'HEAD'], {
  cwd: root,
  encoding: 'utf8',
}).stdout.trim();
const dirty = spawnSync('git', ['status', '--porcelain'], {
  cwd: root,
  encoding: 'utf8',
}).stdout.trim();

const steps = [
  ['clean clone', 'git', ['clone', '--quiet', `"${root}"`, '.']],
  ['checkout commit', 'git', ['checkout', '--quiet', sha]],
  ['install (npm ci)', 'meteor', ['npm', 'ci']],
  ['quality gate', 'meteor', ['npm', 'run', 'quality']],
];

const passed = steps.every(([name, cmd, args]) => step(name, cmd, args));

const report = [
  `Local CI - ${new Date().toISOString()}`,
  `Commit: ${sha}${dirty ? ' (working tree had uncommitted changes: they are NOT tested)' : ''}`,
  `Folder: ${work}`,
  ...log,
  `RESULT: ${passed ? 'PASS' : 'FAIL'}`,
].join('\n');

fs.mkdirSync(path.join(root, 'reports'), { recursive: true });
fs.writeFileSync(path.join(root, 'reports', 'ci-local.txt'), `${report}\n`);
console.log(`\n${report}`);
// Traces of failed browser attempts (kept by Playwright only on failure, flaky retries
// included) are copied out before the clone is removed, so a flaky run can be diagnosed.
const traces = path.join(work, '.e2e-output', 'test-results');
const kept = path.join(root, 'reports', 'ci-test-results');
fs.rmSync(kept, { recursive: true, force: true });
if (fs.existsSync(traces)) fs.cpSync(traces, kept, { recursive: true });
if (passed) fs.rmSync(work, { recursive: true, force: true });
process.exit(passed ? 0 : 1);
