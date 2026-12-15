// Which database the Meteor integration tests may use. They delete and reseed data, so
// only a dedicated, caller-managed, local *_test database named in TEST_MONGO_URL is
// accepted. MONGO_URL is the app's and is never used for tests. Nothing here starts,
// stops or kills a database (review f95cbe4: automatic management was never fully safe).
const { isSafeTestDatabase } = require('../../imports/tests/test-database');

const HOW_TO =
  'start the dedicated test database in another terminal with "meteor npm run test:mongo" ' +
  'and set TEST_MONGO_URL=mongodb://127.0.0.1:27018/quave_test (see README.md)';

const testMongoUrlFrom = (env) => {
  const url = env.TEST_MONGO_URL;
  if (!url) {
    return { ok: false, message: `TEST_MONGO_URL is not set: ${HOW_TO}` };
  }
  if (!isSafeTestDatabase(url)) {
    return {
      ok: false,
      message: `TEST_MONGO_URL must be a local *_test database: ${HOW_TO}`,
    };
  }
  return { ok: true, url };
};

// Windows treats environment names case-insensitively, also for child processes, so every
// spelling of these keys is removed, never only the uppercase one (review c4696d9).
const MONGO_KEYS = new Set(['MONGO_URL', 'MONGO_OPLOG_URL', 'TEST_MONGO_URL']);

const withoutMongoKeys = (env) =>
  Object.fromEntries(
    Object.entries(env).filter(([key]) => !MONGO_KEYS.has(key.toUpperCase()))
  );

// `meteor test`: the designated test database as MONGO_URL, no oplog (standalone instance).
const testMeteorEnv = (env, url) => ({
  ...withoutMongoKeys(env),
  TEST_MONGO_URL: url,
  MONGO_URL: url,
});

// Local CI: the app started by the browser tests uses Meteor's own development database
// (no MONGO_URL); only the integration tests receive the test database, via TEST_MONGO_URL.
const ciEnv = (env, url) => ({
  ...withoutMongoKeys(env),
  CI: 'true',
  TEST_MONGO_URL: url,
});

module.exports = { testMongoUrlFrom, testMeteorEnv, ciEnv };
