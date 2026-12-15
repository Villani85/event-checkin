// Proves the coverage gate fails when it should: thresholds stay at 90%, c8 rejects low
// coverage on a fixture, and check-coverage rejects missing or empty reports.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const c8rc = JSON.parse(fs.readFileSync(path.join(root, '.c8rc.json'), 'utf8'));
const C8 = path.join(root, 'node_modules', 'c8', 'bin', 'c8.js');
const CHECK = path.join(root, 'scripts', 'check-coverage.js');
const METRICS = ['lines', 'functions', 'branches', 'statements'];

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'coverage-probe-'));
const write = (dir, file, text) => {
  fs.mkdirSync(path.dirname(path.join(dir, file)), { recursive: true });
  fs.writeFileSync(path.join(dir, file), text);
};

const LIB = `exports.grade = (n) => {\n  if (n > 90) return 'A';\n  if (n > 80) return 'B';\n  if (n > 70) return 'C';\n  if (n > 60) return 'D';\n  return 'F';\n};\n`;

const runC8 = (calls) => {
  const dir = tmp();
  write(dir, 'lib.js', LIB);
  write(dir, 'run.js', `const { grade } = require('./lib');\n${calls}\n`);
  const thresholds = METRICS.flatMap((m) => [`--${m}`, String(c8rc[m])]);
  const res = spawnSync(
    process.execPath,
    [
      C8,
      '--check-coverage',
      ...thresholds,
      '--include',
      'lib.js',
      '--reporter',
      'text-summary',
      process.execPath,
      'run.js',
    ],
    { cwd: dir, encoding: 'utf8' }
  );
  fs.rmSync(dir, { recursive: true, force: true });
  return res;
};

const runCheck = (setup) => {
  const dir = tmp();
  setup(dir);
  const res = spawnSync(process.execPath, [CHECK], {
    env: { ...process.env, COVERAGE_ROOT: dir },
    encoding: 'utf8',
  });
  fs.rmSync(dir, { recursive: true, force: true });
  return res;
};

const summary = (dir, files) => {
  const entry = { total: 1, covered: 1, pct: 100 };
  const total = { lines: { ...entry, total: files.length ? 10 : 0 } };
  const perFile = Object.fromEntries(
    files.map((f) => [path.join(dir, f), { lines: entry }])
  );
  write(
    dir,
    'coverage/coverage-summary.json',
    JSON.stringify({ total, ...perFile })
  );
};

describe('coverage gate', function coverageSuite() {
  this.timeout(60_000);

  it('keeps every c8 threshold at 90% with check-coverage on', () => {
    METRICS.forEach((m) => assert.equal(c8rc[m], 90, `${m} threshold changed`));
    assert.equal(c8rc['check-coverage'], true);
  });

  it('c8 fails a fixture covered below 90%', () => {
    const res = runC8('grade(95);');
    assert.equal(res.error, undefined);
    assert.equal(res.status, 1, res.stdout + res.stderr);
  });

  it('c8 passes a fixture covered at 100%', () => {
    const res = runC8('[95, 85, 75, 65, 10].forEach(grade);');
    assert.equal(res.status, 0, res.stdout + res.stderr);
  });

  it('reports N/A (exit 0) when there is no application logic', () => {
    const res = runCheck(() => {});
    assert.equal(res.status, 0);
    assert.match(res.stdout, /N\/A/);
  });

  it('fails when logic exists but the report is missing or empty', () => {
    assert.equal(
      runCheck((d) => write(d, 'imports/lib/a.js', 'exports.a = 1;\n')).status,
      1
    );
    const empty = runCheck((d) => {
      write(d, 'imports/lib/a.js', 'exports.a = 1;\n');
      summary(d, []);
    });
    assert.equal(empty.status, 1);
  });

  it('fails when a logic file is missing from the report', () => {
    const res = runCheck((d) => {
      write(d, 'imports/lib/a.js', 'exports.a = 1;\n');
      write(d, 'imports/api/x/x.service.js', 'exports.b = 1;\n');
      summary(d, ['imports/lib/a.js']);
    });
    assert.equal(res.status, 1);
    assert.match(res.stderr, /x\.service\.js/);
  });

  it('passes when every logic file is measured', () => {
    const res = runCheck((d) => {
      write(d, 'imports/lib/a.js', 'exports.a = 1;\n');
      write(d, 'imports/api/x/x.methods.js', 'exports.m = 1;\n');
      summary(d, ['imports/lib/a.js']);
    });
    assert.equal(res.status, 0, res.stderr);
  });
});
