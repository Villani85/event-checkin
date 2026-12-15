// Starts the dedicated test MongoDB in the FOREGROUND, for test:meteor and ci.
// Usage (own terminal, stop it with Ctrl+C): meteor npm run test:mongo
// Port 27018 on 127.0.0.1; data in TEST_MONGO_DBPATH or ~/.quave-test-mongo (kept between
// runs: the tests reseed it). Uses Meteor's bundled mongod, or MONGOD_PATH.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const binary = process.platform === 'win32' ? 'mongod.exe' : 'mongod';
const bundled = path.join(
  process.execPath,
  '..',
  '..',
  'mongodb',
  'bin',
  binary
);
const mongod = process.env.MONGOD_PATH || bundled;
const dbpath =
  process.env.TEST_MONGO_DBPATH || path.join(os.homedir(), '.quave-test-mongo');

if (!fs.existsSync(mongod)) {
  console.error(
    `TEST MONGO: mongod not found at ${mongod}: run with "meteor npm" or set MONGOD_PATH`
  );
  process.exit(1);
}
fs.mkdirSync(dbpath, { recursive: true });
console.log(
  `TEST MONGO: mongodb://127.0.0.1:27018/quave_test (data in ${dbpath}); Ctrl+C to stop`
);
const child = spawn(
  mongod,
  ['--bind_ip', '127.0.0.1', '--port', '27018', '--dbpath', dbpath],
  { stdio: 'inherit' }
);
child.once('error', (error) => {
  console.error(`TEST MONGO: could not start mongod: ${error.message}`);
  process.exitCode = 1;
});
child.once('exit', (code) => {
  process.exitCode = code ?? 1;
});
