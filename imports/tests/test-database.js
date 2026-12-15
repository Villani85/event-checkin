// Decides whether a MongoDB URL is safe for destructive tests. Plain CommonJS so that
// both Meteor (server tests) and Node (unit tests) can load it.
// Accepted: ONE plain local endpoint, no credentials, no options, database named *_test.
// The caller still owns the instance (see README.md, "Test database"): a name is not proof.
const LOCAL_HOSTS = new Set(['127.0.0.1', 'localhost', '[::1]']);

const parse = (url) => {
  try {
    return new URL(url);
  } catch {
    return null;
  }
};

const isPlainLocal = (parsed) =>
  parsed.protocol === 'mongodb:' &&
  LOCAL_HOSTS.has(parsed.hostname) &&
  !parsed.username &&
  !parsed.password &&
  !parsed.search;

const isSafeTestDatabase = (url) => {
  const parsed = parse(url || '');
  if (!parsed || !isPlainLocal(parsed)) return false;
  return /^[a-z0-9_]+_test$/.test(parsed.pathname.replace(/^\//, ''));
};

// Server side: the database Meteor is connected to must be exactly the one the caller
// designated in TEST_MONGO_URL. A raw `meteor test` without it is refused.
const isDesignatedTestDatabase = (env) =>
  isSafeTestDatabase(env.TEST_MONGO_URL) &&
  env.MONGO_URL === env.TEST_MONGO_URL;

module.exports = { isSafeTestDatabase, isDesignatedTestDatabase };
