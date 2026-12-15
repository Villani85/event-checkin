// True when nothing listens on 127.0.0.1:<port>. Synchronous (a short child process) so
// that scripts can check ports before starting anything. Used by ci-local and test-meteor.
// Bounded: a probe that does not answer in 5 s counts as busy (the safe answer).
const { spawnSync } = require('node:child_process');

const isPortFree = (port) =>
  spawnSync(
    process.execPath,
    [
      '-e',
      `require('net').createServer().once('error',()=>process.exit(1)).listen(${port},'127.0.0.1',()=>process.exit(0))`,
    ],
    { timeout: 5_000 }
  ).status === 0;

module.exports = { isPortFree };
