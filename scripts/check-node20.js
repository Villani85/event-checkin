// Quave requires Node 20 compatibility: every locked package must accept Node 20.9 (first 20.x LTS line used here).
const semver = require('semver');
const lock = require('../package-lock.json');

const NODE = '20.9.0';
const incompatible = Object.entries(lock.packages)
  .filter(([name, pkg]) => name && pkg.engines?.node)
  .filter(([, pkg]) => {
    try {
      return !semver.satisfies(NODE, pkg.engines.node);
    } catch {
      return false;
    }
  })
  .map(
    ([name, pkg]) =>
      `${name.replace(/^.*node_modules\//, '')}@${pkg.version} (${pkg.engines.node})`
  );

if (incompatible.length) {
  console.error(
    `NODE 20: FAIL - packages that reject Node ${NODE}:\n${incompatible.join('\n')}`
  );
  process.exit(1);
}
console.log(`NODE 20: OK - every locked package accepts Node ${NODE}.`);
