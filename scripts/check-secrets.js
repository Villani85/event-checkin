// Proves gitleaks detects a planted fake key (checked in its JSON report, not by exit code),
// then scans the whole git history.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const fail = (msg) => {
  console.error(`SECRETS: FAIL - ${msg}`);
  process.exit(1);
};

const run = (args) =>
  spawnSync('gitleaks', args, { stdio: 'pipe', encoding: 'utf8' });

const probeCanary = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'gitleaks-canary-'));
  const report = path.join(dir, 'report.json');
  // Fake AWS-style key built at runtime so this file itself is not a finding.
  const fakeKey = ['AKIA', 'Z7Q4', 'M2XW', 'R8LT', 'K5PB'].join('');
  fs.mkdirSync(path.join(dir, 'src'));
  fs.writeFileSync(
    path.join(dir, 'src', 'config.js'),
    `const awsKey = '${fakeKey}';\n`
  );
  const probe = run([
    'dir',
    path.join(dir, 'src'),
    '--no-banner',
    '--report-format',
    'json',
    '--report-path',
    report,
  ]);
  const findings = fs.existsSync(report)
    ? JSON.parse(fs.readFileSync(report, 'utf8'))
    : null;
  fs.rmSync(dir, { recursive: true, force: true });
  return { probe, findings, fakeKey };
};

const { probe, findings, fakeKey } = probeCanary();
if (probe.error || probe.status === null)
  fail(`gitleaks could not run (${probe.error?.message || 'killed'})`);
if (!Array.isArray(findings))
  fail(
    `no JSON report from gitleaks (exit ${probe.status}): ${probe.stderr.trim()}`
  );
if (!findings.some((f) => f.Secret === fakeKey || f.Match?.includes(fakeKey))) {
  fail('gitleaks did not report the planted fake key');
}

const scan = run(['git', '.', '--no-banner', '--redact']);
if (scan.error || scan.status === null)
  fail('gitleaks history scan could not run');
process.stdout.write(scan.stdout + scan.stderr);
process.exit(scan.status);
