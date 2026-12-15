// Runs the Meteor integration tests on the dedicated test database named in TEST_MONGO_URL
// (caller-managed: `meteor npm run test:mongo` in another terminal, see README.md). With a
// MONGO_URL set, Meteor starts no mongod of its own, so nothing is left running afterwards.
// This script starts no database and stops nothing. Exit code: the one of `meteor test`.
// On Windows launch it from PowerShell or cmd: from Git Bash `meteor test --once` stays
// alive after the tests have passed (measured on 15/12).
const { spawn } = require('node:child_process');
const { testMongoUrlFrom, testMeteorEnv } = require('./lib/test-mongo');

const choice = testMongoUrlFrom(process.env);
if (!choice.ok) {
  console.error(`TEST MONGO: FAIL - ${choice.message}`);
  process.exit(1);
}

const args = ['test', '--once', '--driver-package', 'meteortesting:mocha'];
const child = spawn('meteor', args.concat('--port', '3100'), {
  stdio: 'inherit',
  shell: true,
  env: testMeteorEnv(process.env, choice.url),
});
child.once('error', (error) => {
  console.error(
    `TEST MONGO: FAIL - could not launch meteor test: ${error.message}`
  );
  process.exitCode = 1;
});
child.once('exit', (code, signal) => {
  if (signal)
    console.error(`TEST MONGO: meteor test ended by signal ${signal}`);
  process.exitCode = code ?? 1;
});
