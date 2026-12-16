// Pass issue on the real server: one immutable code per person, collisions retried only on
// the passCode index, honest errors, the partial unique index, and the code never published.
import assert from 'node:assert/strict';
import { Meteor } from 'meteor/meteor';
import { People } from '../../people/people';
import { Communities } from '../../communities/communities';
import '../startup/server/register-api';
import { passInternals, startPassIndex } from '../api/pass/pass.methods';
import { resetAndSeed } from './helpers';

const issue = (id) => Meteor.callAsync('pass.issue', id);
const A = 10; // index of 'A' in the alphabet
const B = 11;
// Replaces one People method for the duration of a test.
const stub = (name, fn) => {
  People[name] = fn;
  return () => delete People[name];
};
const draws = (...values) => {
  let i = 0;
  return () => values[Math.min(i++, values.length - 1)];
};

describe('pass issue', function passIssueSuite() {
  this.timeout(60_000);
  let people;
  const realRandomInt = passInternals.randomInt;

  beforeEach(async () => {
    await resetAndSeed();
    await startPassIndex();
    people = await People.find(
      {},
      { sort: { lastName: 1 }, limit: 3 }
    ).fetchAsync();
  });
  afterEach(() => {
    passInternals.randomInt = realRandomInt;
  });

  it('issues one code, formatted, and returns the same code again', async () => {
    const first = await issue(people[0]._id);
    assert.match(first.code, /^[0-9A-HJKMNP-TV-Z]{4}-[0-9A-HJKMNP-TV-Z]{4}$/);
    assert.deepEqual(await issue(people[0]._id), first);
    const stored = await People.findOneAsync(people[0]._id);
    assert.equal(stored.passCode, first.code.replace('-', ''));
  });

  it('answers null for an unknown person and rejects invalid ids', async () => {
    assert.equal(await issue('no-such-person'), null);
    await assert.rejects(issue({ $ne: null }), /Match/);
    await assert.rejects(issue(''), /Match/);
  });

  it('two concurrent issues for one person give one code', async () => {
    const [a, b] = await Promise.all([
      issue(people[0]._id),
      issue(people[0]._id),
    ]);
    assert.deepEqual(a, b);
  });

  it('retries on a collision with another person and never writes null', async () => {
    await People.updateAsync(people[1]._id, { $set: { passCode: 'AAAAAAAA' } });
    passInternals.randomInt = draws(A, A, A, A, A, A, A, A, B);
    assert.deepEqual(await issue(people[0]._id), { code: 'BBBB-BBBB' });
  });

  it('gives up after five collisions without writing anything', async () => {
    await People.updateAsync(people[1]._id, { $set: { passCode: 'AAAAAAAA' } });
    passInternals.randomInt = () => A;
    await assert.rejects(issue(people[0]._id), { error: 'pass-unavailable' });
    const stored = await People.findOneAsync(people[0]._id);
    assert.equal('passCode' in stored, false);
  });

  it('turns other database errors into pass-failed, without the code in the message', async () => {
    const restore = stub('updateAsync', () => {
      throw new Error('E11000 duplicate key { passCode: "SECRET12" }');
    });
    try {
      const error = await issue(people[0]._id).catch((e) => e);
      assert.equal(error.error, 'pass-failed');
      assert.equal(JSON.stringify(error).includes('SECRET12'), false);
    } finally {
      restore();
    }
  });

  it('an unexplained zero-change update is an error, not an invented code', async () => {
    const restore = stub('updateAsync', async () => 0);
    try {
      await assert.rejects(issue(people[0]._id), { error: 'pass-failed' });
    } finally {
      restore();
    }
  });

  it('the index keeps codes unique and allows any number of people without one', async () => {
    await People.updateAsync(people[0]._id, { $set: { passCode: 'CCCCCCCC' } });
    await assert.rejects(
      People.updateAsync(people[1]._id, { $set: { passCode: 'CCCCCCCC' } }),
      (error) => error.code === 11000
    );
    assert.ok(
      (await People.find({ passCode: { $exists: false } }).countAsync()) > 2
    );
  });

  it('without the index the pass methods refuse and attendance still works', async () => {
    await startPassIndex(() => Promise.reject(new Error('index failed')));
    try {
      await assert.rejects(issue(people[0]._id), { error: 'pass-unavailable' });
      assert.equal(
        await Meteor.callAsync('attendance.checkIn', people[0]._id, null),
        true
      );
    } finally {
      await startPassIndex();
    }
  });

  it('people.byCommunity never publishes the code', async () => {
    await issue(people[0]._id);
    const event = await Communities.findOneAsync(people[0].communityId);
    const handler = Meteor.server.publish_handlers['people.byCommunity'];
    const cursor = await handler.apply({ userId: null }, [event._id]);
    const published = await cursor.fetchAsync();
    assert.ok(published.some((p) => p._id === people[0]._id));
    published.forEach((p) => assert.equal('passCode' in p, false));
  });
});
