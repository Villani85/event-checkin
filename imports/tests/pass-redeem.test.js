// Check-in by pass on the real server: resolve (read only) then redeem with the expectation
// of that resolve. Replays never open a visit, races change one person once, answers are
// truthful, errors say on which side of the write they happened. See docs/PASS.md.
import assert from 'node:assert/strict';
import { Meteor } from 'meteor/meteor';
import { People } from '../../people/people';
import '../startup/server/register-api';
import { startPassIndex } from '../api/pass/pass.methods';
import { resetAndSeed } from './helpers';

const resolve = (event, code) => Meteor.callAsync('pass.resolve', event, code);
const redeem = (event, code, expected) =>
  Meteor.callAsync('pass.redeem', event, code, expected);
const checkOut = (id, visitId) =>
  Meteor.callAsync('attendance.checkOut', id, visitId);
const load = (id) => People.findOneAsync(id);
const ageCheckIn = (id) =>
  People.updateAsync(id, { $set: { checkInAt: new Date(Date.now() - 6000) } });
const leave = async (id) => {
  await ageCheckIn(id);
  assert.equal(await checkOut(id, (await load(id)).visitId), true);
};
const stub = (name, fn) => {
  People[name] = fn;
  return () => delete People[name];
};

describe('pass check-in', function passRedeemSuite() {
  this.timeout(60_000);
  let person;
  let other;
  let code;

  beforeEach(async () => {
    await resetAndSeed();
    await startPassIndex();
    person = await People.findOneAsync({}, { sort: { lastName: 1 } });
    other = await People.findOneAsync({
      communityId: { $ne: person.communityId },
    });
    code = (await Meteor.callAsync('pass.issue', person._id)).code;
  });

  it('resolves unknown, ready and already-in, scoped to the event', async () => {
    assert.deepEqual(await resolve(person.communityId, 'ZZZZ-ZZZZ'), {
      status: 'unknown',
    });
    assert.deepEqual(await resolve(other.communityId, code), {
      status: 'unknown',
    });
    const ready = await resolve(person.communityId, code.toLowerCase());
    assert.deepEqual(ready.expectedPreviousVisitId, null);
    assert.equal(ready.status, 'ready');
    await redeem(person.communityId, code, null);
    assert.equal(
      (await resolve(person.communityId, code)).status,
      'already-in'
    );
  });

  it('redeem checks in with server values and the name read before the write', async () => {
    const answer = await redeem(person.communityId, code, null);
    assert.equal(answer.status, 'checked-in');
    assert.equal(answer.name, `${person.firstName} ${person.lastName}`);
    const stored = await load(person._id);
    assert.ok(stored.visitId && stored.checkInAt instanceof Date);
  });

  it('a replayed redeem after check-out changes nothing; a fresh resolve re-enters', async () => {
    await redeem(person.communityId, code, null);
    const v1 = (await load(person._id)).visitId;
    await leave(person._id);
    assert.deepEqual(await redeem(person.communityId, code, null), {
      status: 'stale',
    });
    const again = await resolve(person.communityId, code);
    assert.equal(again.expectedPreviousVisitId, v1);
    assert.equal(
      (await redeem(person.communityId, code, v1)).status,
      'checked-in'
    );
    const v2 = (await load(person._id)).visitId;
    assert.notEqual(v2, v1);
    await leave(person._id);
    assert.deepEqual(await redeem(person.communityId, code, v1), {
      status: 'stale',
    });
    assert.equal((await load(person._id)).visitId, v2);
  });

  it('a direct redeem with a code of another event is stale', async () => {
    assert.deepEqual(await redeem(other.communityId, code, null), {
      status: 'stale',
    });
    assert.equal('visitId' in (await load(person._id)), false);
  });

  it('ten concurrent redeems and a manual check-in: one change', async () => {
    const answers = await Promise.all([
      ...Array.from({ length: 10 }, () =>
        redeem(person.communityId, code, null)
      ),
      Meteor.callAsync('attendance.checkIn', person._id, null),
    ]);
    const changes = answers.filter(
      (a) => a === true || a.status === 'checked-in'
    );
    assert.equal(changes.length, 1);
    answers
      .filter((a) => a !== true && a !== false && a.status !== 'checked-in')
      .forEach((a) => assert.equal(a.status, 'already-in'));
  });

  it('a check-in and check-out by another desk before the redeem make it stale', async () => {
    const { expectedPreviousVisitId } = await resolve(person.communityId, code);
    await Meteor.callAsync('attendance.checkIn', person._id, null);
    await leave(person._id);
    assert.deepEqual(
      await redeem(person.communityId, code, expectedPreviousVisitId),
      {
        status: 'stale',
      }
    );
  });

  it('a deleted person is stale', async () => {
    await People.removeAsync(person._id);
    assert.deepEqual(await redeem(person.communityId, code, null), {
      status: 'stale',
    });
  });

  it('a failure before the write is pass-failed and changes nothing', async () => {
    const restore = stub('findOneAsync', () =>
      Promise.reject(new Error('read'))
    );
    try {
      await assert.rejects(redeem(person.communityId, code, null), {
        error: 'pass-failed',
      });
      await assert.rejects(resolve(person.communityId, code), {
        error: 'pass-failed',
      });
    } finally {
      restore();
    }
    assert.equal('visitId' in (await load(person._id)), false);
  });

  it('a failure in or after the write is pass-outcome-unknown', async () => {
    let restore = stub('updateAsync', () => Promise.reject(new Error('write')));
    try {
      await assert.rejects(redeem(person.communityId, code, null), {
        error: 'pass-outcome-unknown',
      });
    } finally {
      restore();
    }
    await Meteor.callAsync('attendance.checkIn', person._id, null);
    await leave(person._id);
    const realFind = People.findOneAsync.bind(People);
    let reads = 0;
    restore = stub('findOneAsync', (...args) =>
      ++reads === 1 ? realFind(...args) : Promise.reject(new Error('reread'))
    );
    try {
      await assert.rejects(redeem(person.communityId, code, null), {
        error: 'pass-outcome-unknown',
      });
    } finally {
      restore();
    }
  });
});

describe('pass check-in input', function passInputSuite() {
  this.timeout(60_000);
  let person;
  let code;

  before(async () => {
    await resetAndSeed();
    await startPassIndex();
    person = await People.findOneAsync({}, { sort: { lastName: 1 } });
    code = (await Meteor.callAsync('pass.issue', person._id)).code;
  });

  it('rejects invalid codes, ids and expectations with Match.Error', async () => {
    const bad = [
      [person.communityId, '7K3M\nQ9TD'],
      [person.communityId, '7K3M\r\nQ9TD'],
      [person.communityId, ''],
      [person.communityId, 'ABCDEFG'],
      [person.communityId, { $ne: null }],
      [{ $ne: null }, code],
      ['', code],
    ];
    await Promise.all(
      bad.map(([event, raw]) => assert.rejects(resolve(event, raw), /Match/))
    );
    await assert.rejects(
      redeem(person.communityId, code, { $exists: true }),
      /Match/
    );
    await assert.rejects(redeem(person.communityId, code, ''), /Match/);
  });
});
