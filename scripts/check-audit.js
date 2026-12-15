// Blocks NEW high/critical npm advisories, compared by advisory id (not by package name),
// and fails when npm audit itself does not complete.
const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const baselineFile = path.join(
  __dirname,
  '..',
  'security',
  'audit-baseline.json'
);
const BLOCKING = new Set(['high', 'critical']);

const fail = (msg) => {
  console.error(`AUDIT: FAIL - ${msg}`);
  process.exit(1);
};

const runAudit = () => {
  const out = spawnSync('npm', ['audit', '--json'], {
    encoding: 'utf8',
    shell: true,
    maxBuffer: 1e8,
  });
  let json;
  try {
    json = JSON.parse(out.stdout);
  } catch {
    fail(`npm audit did not return JSON (exit ${out.status})`);
  }
  if (json.error || !json.metadata?.vulnerabilities || !json.vulnerabilities) {
    fail(
      `npm audit did not complete: ${json.error?.summary || 'missing report'}`
    );
  }
  return json;
};

// Each "via" object is one advisory; strings point to another package and are covered there.
const advisoryIds = (audit) =>
  Object.values(audit.vulnerabilities)
    .flatMap((v) =>
      v.via
        .filter((via) => typeof via === 'object')
        .map((via) => ({ pkg: v.name, via }))
    )
    .filter(({ via }) => BLOCKING.has(via.severity))
    .map(({ pkg, via }) => `${pkg}:${via.source}:${via.severity}`);

const current = [...new Set(advisoryIds(runAudit()))].sort();

if (process.argv.includes('--update')) {
  fs.writeFileSync(baselineFile, `${JSON.stringify(current, null, 2)}\n`);
  console.log(
    `AUDIT: baseline written with ${current.length} high/critical advisories.`
  );
  process.exit(0);
}

const baseline = new Set(JSON.parse(fs.readFileSync(baselineFile, 'utf8')));
const added = current.filter((id) => !baseline.has(id));
if (added.length) fail(`new high/critical advisories: ${added.join(', ')}`);
console.log(
  `AUDIT: OK - ${current.length} known high/critical advisories (baseline), none new.`
);
