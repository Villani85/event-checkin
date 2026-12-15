// The browser-test guard (scripts/test-e2e.js) must fail the run when the app log shows a
// restart, wherever the stream chunks split the line, on stdout and on stderr, and must
// keep Playwright's own exit code otherwise (review 91ea18d, B5). The real script runs
// against a fake child process in a vm context, as in the reviewer's restart-regression.cjs
// (arrays made in that context are copied before deepEqual, which compares prototypes).
// The app it starts must use only the dedicated test database, never the app's own or an
// inherited one (review 2c877b2, B1).
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = fs.readFileSync(
  path.join(__dirname, '..', '..', 'scripts', 'test-e2e.js'),
  'utf8'
);
const STOP = Symbol('exit');

const TEST_URL = 'mongodb://127.0.0.1:27018/quave_test';
const realTestMongo = require('../../scripts/lib/test-mongo');

const runGuard = ({
  out = [],
  err = [],
  code = 0,
  env = { PATH: 'x', TEST_MONGO_URL: TEST_URL },
}) => {
  const handlers = {};
  const spawned = {};
  const child = {
    stdout: {
      on: (event, fn) => {
        handlers.out = fn;
      },
    },
    stderr: {
      on: (event, fn) => {
        handlers.err = fn;
      },
    },
    on: (event, fn) => {
      handlers.close = fn;
    },
  };
  const fakeProcess = {
    argv: ['node', 'test-e2e.js', '--project=desktop'],
    env,
    stdout: { write: () => {} },
    stderr: { write: () => {} },
    exit: (value) => {
      spawned.exit = value;
      throw STOP;
    },
  };
  const fakeRequire = (name) =>
    name === './lib/test-mongo'
      ? realTestMongo
      : {
          spawn: (cmd, args, options) => {
            Object.assign(spawned, { cmd, args, options });
            return child;
          },
        };
  try {
    vm.runInNewContext(SOURCE, {
      require: fakeRequire,
      process: fakeProcess,
      console: { error: () => {} },
    });
  } catch (e) {
    if (e !== STOP) throw e;
    return spawned;
  }
  out.forEach((chunk) => handlers.out(Buffer.from(chunk)));
  err.forEach((chunk) => handlers.err(Buffer.from(chunk)));
  try {
    handlers.close(code);
  } catch (e) {
    if (e !== STOP) throw e;
  }
  return spawned;
};

describe('browser-test restart guard', () => {
  it('fails on a restart line in one chunk', () => {
    assert.equal(
      runGuard({ out: ['[WebServer] => Server modified -- restarting...\n'] })
        .exit,
      1
    );
  });

  it('fails when the line is split across chunks', () => {
    assert.equal(
      runGuard({ out: ['Server modified -- re', 'starting'] }).exit,
      1
    );
    assert.equal(
      runGuard({ out: ['Ser', 'ver modif', 'ied -- restarting'] }).exit,
      1
    );
  });

  it('fails on a restart seen on stderr only', () => {
    assert.equal(
      runGuard({ err: ['=> Meteor server ', 'restarted at: x'] }).exit,
      1
    );
  });

  it('does not join stdout and stderr into a false restart', () => {
    assert.equal(
      runGuard({ out: ['Server modified -- re'], err: ['starting'] }).exit,
      0
    );
  });

  it('keeps the Playwright exit code when there is no restart', () => {
    assert.equal(runGuard({ out: ['15 passed (1.2m)\n'] }).exit, 0);
    assert.equal(runGuard({ out: ['1 failed\n'], code: 1 }).exit, 1);
  });

  it('always lets Playwright start its own server (CI=1), passing the arguments on', () => {
    const run = runGuard({});
    assert.equal(run.options.env.CI, '1');
    assert.equal(run.options.env.PATH, 'x');
    assert.deepEqual(
      [...run.args],
      ['playwright', 'test', '--project=desktop']
    );
  });

  it('refuses to start without the dedicated test database', () => {
    const run = runGuard({ env: { PATH: 'x' } });
    assert.equal(run.exit, 1);
    assert.equal(run.cmd, undefined);
    const unsafe = runGuard({
      env: { TEST_MONGO_URL: 'mongodb://db.example.com:27017/quave' },
    });
    assert.equal(unsafe.exit, 1);
    assert.equal(unsafe.cmd, undefined);
  });

  it('gives the app only the test database, whatever Mongo settings it inherits', () => {
    const run = runGuard({
      env: {
        PATH: 'x',
        TEST_MONGO_URL: TEST_URL,
        MONGO_URL: 'mongodb://db.example.com:27017/app',
        mongo_oplog_url: 'mongodb://db.example.com:27017/local',
        Mongo_Url: 'mongodb://db.example.com:27017/other',
      },
    });
    const mongoKeys = Object.keys(run.options.env).filter((key) =>
      key.toUpperCase().startsWith('MONGO')
    );
    assert.deepEqual(mongoKeys, ['MONGO_URL']);
    assert.equal(run.options.env.MONGO_URL, TEST_URL);
    assert.equal(run.options.env.TEST_MONGO_URL, TEST_URL);
  });
});
