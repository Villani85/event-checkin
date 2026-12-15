// test:meteor runs on a dedicated test MongoDB that the caller starts and owns
// (`npm run test:mongo`, see README.md). The scripts never start, stop or kill a database:
// review f95cbe4 showed that managing one automatically was never fully safe.
const assert = require('node:assert/strict');
const {
  testMongoUrlFrom,
  testMeteorEnv,
  ciEnv,
} = require('../../scripts/lib/test-mongo');

describe('test:meteor database choice', () => {
  it('uses TEST_MONGO_URL when it is a local *_test database', () => {
    const url = 'mongodb://127.0.0.1:27018/quave_test';
    assert.deepEqual(testMongoUrlFrom({ TEST_MONGO_URL: url }), {
      ok: true,
      url,
    });
  });

  it('refuses to run without TEST_MONGO_URL and says how to start one', () => {
    const result = testMongoUrlFrom({});
    assert.equal(result.ok, false);
    assert.match(result.message, /TEST_MONGO_URL is not set/);
    assert.match(result.message, /npm run test:mongo/);
  });

  it('refuses remote, non-test and malformed databases', () => {
    const unsafe = [
      'mongodb://10.0.0.5:27017/quave_test',
      'mongodb://127.0.0.1:27018/quave',
      'mongodb+srv://cluster.example.net/quave_test',
      'mongodb://127.0.0.1:3101/meteor',
      'not a url',
    ];
    unsafe.forEach((url) => {
      const result = testMongoUrlFrom({ TEST_MONGO_URL: url });
      assert.equal(result.ok, false, url);
      assert.match(result.message, /local \*_test database/);
    });
  });

  it('ignores MONGO_URL, which belongs to the app, not to the tests', () => {
    const result = testMongoUrlFrom({
      MONGO_URL: 'mongodb://127.0.0.1:27018/quave_test',
    });
    assert.equal(result.ok, false);
  });
});

describe('test:meteor environment', () => {
  const url = 'mongodb://127.0.0.1:27018/quave_test';
  const hostile = {
    PATH: 'x',
    TEST_MONGO_URL: url,
    MONGO_URL: 'mongodb://10.0.0.5:27017/production',
    MONGO_OPLOG_URL: 'mongodb://10.0.0.5:27017/local',
  };

  it('points Meteor at the test database and drops inherited app Mongo settings', () => {
    assert.deepEqual(testMeteorEnv(hostile, url), {
      PATH: 'x',
      TEST_MONGO_URL: url,
      MONGO_URL: url,
    });
  });

  it('does not change the caller environment', () => {
    testMeteorEnv(hostile, url);
    assert.equal(hostile.MONGO_URL, 'mongodb://10.0.0.5:27017/production');
  });
});

// Windows environment names are case-insensitive (Node docs, process.env and
// child_process): every spelling of a Mongo key must go, not only the uppercase one.
describe('child environments on Windows (review c4696d9)', () => {
  const url = 'mongodb://127.0.0.1:27018/quave_test';
  const mixed = () => ({
    Path: 'x',
    HOME: 'h',
    mongo_url: 'mongodb://10.0.0.5:27017/production',
    Mongo_Oplog_Url: 'mongodb://10.0.0.5:27017/local',
    MONGO_OPLOG_URL: 'mongodb://10.0.0.5:27017/local',
    test_mongo_url: 'mongodb://127.0.0.1:27018/stale_test',
  });

  it('integration: exactly the canonical test keys, unrelated variables kept', () => {
    assert.deepEqual(testMeteorEnv(mixed(), url), {
      Path: 'x',
      HOME: 'h',
      TEST_MONGO_URL: url,
      MONGO_URL: url,
    });
  });

  it('ci: no app Mongo key in any case, canonical TEST_MONGO_URL, CI=true', () => {
    assert.deepEqual(ciEnv(mixed(), url), {
      Path: 'x',
      HOME: 'h',
      CI: 'true',
      TEST_MONGO_URL: url,
    });
  });

  it('leaves the caller object untouched', () => {
    const env = mixed();
    testMeteorEnv(env, url);
    ciEnv(env, url);
    assert.deepEqual(env, mixed());
  });
});
