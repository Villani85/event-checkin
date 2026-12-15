// Proves the quality gate blocks violations: each case lints a deliberately bad snippet
// with the project's real ESLint configuration and expects the named rule to fire as an error.
// If someone switches a rule off or loosens a threshold, the matching case fails.
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { ESLint } = require('eslint');

const root = path.resolve(__dirname, '..', '..');
const eslint = new ESLint({ cwd: root });

const lines = (n, line) =>
  Array.from({ length: n }, (_, i) => line(i)).join('\n');
const fn = (body) => `export const f = (a) => {\n${body}\n  return a;\n};\n`;

const lint = async (code, file) => {
  const [result] = await eslint.lintText(code, {
    filePath: path.join(root, file),
  });
  return result.messages;
};

const expectError = async (code, file, ruleId) => {
  const messages = await lint(code, file);
  const hit = messages.find((m) => m.ruleId === ruleId);
  assert.ok(hit, `${ruleId} did not fire on ${file}`);
  assert.equal(hit.severity, 2, `${ruleId} is not an error`);
};

const expectNoError = async (code, file, ruleId) => {
  const messages = await lint(code, file);
  assert.equal(
    messages.filter((m) => m.ruleId === ruleId).length,
    0,
    `${ruleId} fired on a case that is within the limit`
  );
};

const branches = (n) => lines(n, (i) => `  if (a === ${i}) a += 1;`);
const statements = (n) => lines(n, (i) => `  a += ${i};`);
const nested = (depth) =>
  `${'  if (a) {\n'.repeat(depth)}    a += 1;\n${'  }\n'.repeat(depth)}`;

describe('quality gate blocks violations', () => {
  it('rejects a source file over 300 lines', async () => {
    const code = `${lines(301, (i) => `export const v${i} = ${i};`)}\n`;
    await expectError(code, 'imports/lib/too-long.js', 'max-lines');
  });

  it('accepts a source file of exactly 300 lines', async () => {
    const code = `${lines(300, (i) => `export const v${i} = ${i};`)}\n`;
    const messages = await lint(code, 'imports/lib/ok-length.js');
    assert.equal(messages.filter((m) => m.ruleId === 'max-lines').length, 0);
  });

  it('rejects a React component file over 150 lines', async () => {
    const code = `${lines(151, (i) => `export const v${i} = ${i};`)}\n`;
    await expectError(code, 'ui/components/TooLong.jsx', 'max-lines');
    await expectError(code, 'ui/TooLong.js', 'max-lines');
  });

  it('accepts a 40-line function and rejects a 41-line one', async () => {
    // fn() adds 3 lines (signature, return, closing brace) to the body.
    await expectNoError(
      fn(statements(37)),
      'imports/lib/fn40.js',
      'max-lines-per-function'
    );
    await expectError(
      fn(statements(38)),
      'imports/lib/fn41.js',
      'max-lines-per-function'
    );
  });

  it('accepts complexity 10 and rejects complexity 11', async () => {
    await expectNoError(fn(branches(9)), 'imports/lib/c10.js', 'complexity');
    await expectError(fn(branches(10)), 'imports/lib/c11.js', 'complexity');
  });

  it('ignores inline eslint-disable comments', async () => {
    const code = `/* eslint-disable complexity */\n${fn(branches(10))}`;
    await expectError(code, 'imports/lib/disabled.js', 'complexity');
  });

  it('accepts nesting 3 and rejects nesting 4', async () => {
    await expectNoError(fn(nested(3)), 'imports/lib/d3.js', 'max-depth');
    await expectError(fn(nested(4)), 'imports/lib/d4.js', 'max-depth');
  });

  it('accepts 4 parameters and rejects 5', async () => {
    const four = 'export const f = (a, b, c, d) => a + b + c + d;\n';
    const five = 'export const f = (a, b, c, d, e) => a + b + c + d + e;\n';
    await expectNoError(four, 'imports/lib/p4.js', 'max-params');
    await expectError(five, 'imports/lib/p5.js', 'max-params');
  });

  it('rejects unused variables and duplicate imports', async () => {
    await expectError(
      'const unused = 1;\n',
      'imports/lib/unused.js',
      'no-unused-vars'
    );
    const dup =
      "import { a } from './x';\nimport { b } from './x';\n\nexport const c = a + b;\n";
    await expectError(dup, 'imports/lib/dup.js', 'no-duplicate-imports');
  });

  it('rejects focused and skipped tests', async () => {
    await expectError(
      "it.only('x', () => {});\n",
      'tests/unit/quality-gate.test.js',
      'mocha/no-exclusive-tests'
    );
    await expectError(
      "it.skip('x', () => {});\n",
      'tests/unit/quality-gate.test.js',
      'mocha/no-skipped-tests'
    );
    await expectError(
      "test.only('x', () => {});\n",
      'tests/e2e/smoke.spec.js',
      'mocha/no-exclusive-tests'
    );
  });

  it('fails the lint script on a single warning', () => {
    const pkg = JSON.parse(
      fs.readFileSync(path.join(root, 'package.json'), 'utf8')
    );
    assert.match(pkg.scripts.lint, /--max-warnings 0/);
  });
});

describe('duplication gate', function duplicationSuite() {
  this.timeout(60_000);

  const JSCPD = path.join(root, 'node_modules', 'jscpd', 'run-jscpd.js');
  const { threshold } = JSON.parse(
    fs.readFileSync(path.join(root, '.jscpd.json'), 'utf8')
  );
  const body = (seed) =>
    lines(30, (i) => `  total += values[${i}] * ${i * seed + 1};`);
  const file = (name, seed) =>
    `export const ${name} = (values) => {\n  let total = 0;\n${body(seed)}\n  return total;\n};\n`;

  const scan = (files) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'jscpd-probe-'));
    Object.entries(files).forEach(([n, c]) =>
      fs.writeFileSync(path.join(dir, n), c)
    );
    const args = [
      JSCPD,
      '--threshold',
      String(threshold),
      '--min-tokens',
      '50',
    ];
    const run = spawnSync(
      process.execPath,
      [...args, '--reporters', 'json', '--output', 'out', '--silent', '.'],
      { cwd: dir, encoding: 'utf8' }
    );
    const reportFile = path.join(dir, 'out', 'jscpd-report.json');
    const report = fs.existsSync(reportFile)
      ? JSON.parse(fs.readFileSync(reportFile, 'utf8'))
      : null;
    fs.rmSync(dir, { recursive: true, force: true });
    return { run, report };
  };

  it('keeps the threshold strictly below 3%', () => {
    assert.ok(threshold < 3);
  });

  it('fails on duplicated code and reports the clone', () => {
    const { run, report } = scan({
      'a.js': file('a', 1),
      'b.js': file('b', 1),
    });
    assert.equal(run.error, undefined);
    assert.equal(run.status, 1, run.stderr);
    assert.ok(report && report.duplicates.length > 0, 'no clone in report');
  });

  it('passes on distinct code', () => {
    const { run, report } = scan({
      'a.js': file('a', 1),
      'b.js': file('b', 7),
    });
    assert.equal(run.status, 0, run.stdout + run.stderr);
    assert.equal(report.duplicates.length, 0);
  });
});
