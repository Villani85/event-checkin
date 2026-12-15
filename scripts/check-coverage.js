// Coverage gate on top of c8: "0 of 0 lines" is never a pass, and every application
// logic file must appear in the report (nothing silently excluded).
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(
  process.env.COVERAGE_ROOT || path.join(__dirname, '..')
);
const LOGIC_DIRS = ['imports/api', 'imports/lib'];
const NOT_UNIT_TESTED = /\.(test|methods|publications)\.js$/;

const logicFiles = () =>
  LOGIC_DIRS.flatMap((dir) => {
    const abs = path.join(root, dir);
    if (!fs.existsSync(abs)) return [];
    return fs
      .readdirSync(abs, { recursive: true })
      .filter((f) => f.endsWith('.js') && !NOT_UNIT_TESTED.test(f))
      .map((f) => path.join(abs, f).toLowerCase());
  });

const readSummary = () => {
  const file = path.join(root, 'coverage', 'coverage-summary.json');
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : null;
};

const evaluate = () => {
  const files = logicFiles();
  if (!files.length)
    return {
      ok: true,
      msg: 'N/A - no application logic in imports/api or imports/lib yet (not a pass).',
    };
  const summary = readSummary();
  if (!summary)
    return {
      ok: false,
      msg: 'FAIL - application logic exists but there is no coverage report.',
    };
  if (summary.total.lines.total === 0)
    return {
      ok: false,
      msg: 'FAIL - application logic exists but no line was measured.',
    };
  const measured = new Set(Object.keys(summary).map((f) => f.toLowerCase()));
  const missing = files.filter((f) => !measured.has(f));
  if (missing.length)
    return {
      ok: false,
      msg: `FAIL - logic files not measured: ${missing.join(', ')}`,
    };
  return {
    ok: true,
    msg: `${summary.total.lines.pct}% of ${summary.total.lines.total} lines measured.`,
  };
};

const { ok, msg } = evaluate();
(ok ? console.log : console.error)(`COVERAGE: ${msg}`);
process.exit(ok ? 0 : 1);
