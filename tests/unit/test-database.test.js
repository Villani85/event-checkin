// The destructive Meteor tests must only ever run on a local, dedicated test database.
const assert = require('node:assert/strict');
const {
  isSafeTestDatabase,
  isDesignatedTestDatabase,
} = require('../../imports/tests/test-database');

describe('test database guard', () => {
  it('accepts local databases named *_test', () => {
    assert.equal(
      isSafeTestDatabase('mongodb://127.0.0.1:27018/quave_test'),
      true
    );
    assert.equal(
      isSafeTestDatabase('mongodb://localhost:27017/app_test'),
      true
    );
  });

  it("rejects Meteor's own 'meteor' database on any port (review dcb5667)", () => {
    assert.equal(isSafeTestDatabase('mongodb://127.0.0.1:3101/meteor'), false);
    assert.equal(isSafeTestDatabase('mongodb://127.0.0.1:3001/meteor'), false);
  });

  it('rejects options, credentials and several hosts: one plain local endpoint only', () => {
    [
      'mongodb://127.0.0.1:27018/quave_test?replicaSet=rs0',
      'mongodb://127.0.0.1:27018/quave_test?directConnection=false',
      'mongodb://user:pw@127.0.0.1:27018/quave_test',
      'mongodb://127.0.0.1:27018,10.0.0.5:27017/quave_test',
    ].forEach((url) => assert.equal(isSafeTestDatabase(url), false, url));
  });

  it('rejects hosts that only start with localhost', () => {
    assert.equal(
      isSafeTestDatabase('mongodb://localhost.example.com/quave_test'),
      false
    );
    assert.equal(
      isSafeTestDatabase('mongodb://127.0.0.1.evil.io/quave_test'),
      false
    );
  });

  it('rejects remote, SRV and malformed URLs', () => {
    assert.equal(
      isSafeTestDatabase('mongodb+srv://cluster.mongodb.net/quave_test'),
      false
    );
    assert.equal(isSafeTestDatabase('mongodb://10.0.0.5/quave_test'), false);
    assert.equal(isSafeTestDatabase('not a url'), false);
    assert.equal(isSafeTestDatabase(undefined), false);
  });

  it('rejects development and production database names', () => {
    assert.equal(
      isSafeTestDatabase('mongodb://127.0.0.1:27018/quave_app'),
      false
    );
    assert.equal(
      isSafeTestDatabase('mongodb://127.0.0.1:3001/meteor_dev'),
      false
    );
    assert.equal(
      isSafeTestDatabase('mongodb://127.0.0.1:27017/test_backup'),
      false
    );
  });
});

describe('designated test database (server side)', () => {
  const url = 'mongodb://127.0.0.1:27018/quave_test';

  it('accepts only when MONGO_URL is exactly the TEST_MONGO_URL the caller chose', () => {
    assert.equal(
      isDesignatedTestDatabase({ TEST_MONGO_URL: url, MONGO_URL: url }),
      true
    );
  });

  it('refuses a raw meteor test run without TEST_MONGO_URL', () => {
    assert.equal(isDesignatedTestDatabase({ MONGO_URL: url }), false);
  });

  it('refuses when MONGO_URL points somewhere else', () => {
    assert.equal(
      isDesignatedTestDatabase({
        TEST_MONGO_URL: url,
        MONGO_URL: 'mongodb://127.0.0.1:27018/other_test',
      }),
      false
    );
  });

  it('refuses an unsafe TEST_MONGO_URL even when both match', () => {
    const unsafe = 'mongodb://127.0.0.1:3101/meteor';
    assert.equal(
      isDesignatedTestDatabase({ TEST_MONGO_URL: unsafe, MONGO_URL: unsafe }),
      false
    );
  });
});
