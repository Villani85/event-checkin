// Pass failures injected at precise points (review 310d51c, N18): an applied redeem whose
// acknowledgement is lost, a concurrent issue that wins during the last collision, a
// read-back failure after an applied issue, a real duplicate-key error on another index,
// and a failed passCode index with every pass method and both attendance methods.
import assert from 'node:assert/strict';
import { Meteor } from 'meteor/meteor';
import { People } from '../../people/people';
import '../startup/server/register-api';
import { passInternals, startPassIndex } from '../api/pass/pass.methods';
import { resetAndSeed } from './helpers';

const A = 10; // index of 'A' in the alphabet
const realUpdate = People.updateAsync.bind(People);
const realFind = People.findOneAsync.bind(People);
// Replaces one People method for the duration of a test; returns the restore function.
const stub = (name, fn) => {
  People[name] = fn;
  return () => delete People[name];
};
const passCodeDuplicate = () =>
  Object.assign(new Error('E11000'), {
    code: 11000,
    keyPattern: { passCode: 1 },
  });

describe('pass failures at precise points', function passFailuresSuite() {
  this.timeout(60_000);
  let person;
  let restore = () => {};
  const realRandomInt = passInternals.randomInt;

  beforeEach(async () => {
    await resetAndSeed();
    await startPassIndex();
    person = await People.findOneAsync({}, { sort: { lastName: 1 } });
  });
  afterEach(() => {
    restore();
    restore = () => {};
    passInternals.randomInt = realRandomInt;
  });

  it('redeem applied, then its acknowledgement fails: unknown outcome, one write, no re-read', async () => {
    const { code } = await Meteor.callAsync('pass.issue', person._id);
    let writes = 0;
    let reads = 0;
    restore = stub('updateAsync', async (...args) => {
      writes += 1;
      await realUpdate(...args);
      throw new Error('acknowledgement lost');
    });
    const restoreFind = stub('findOneAsync', (...args) => {
      reads += 1;
      return realFind(...args);
    });
    const restoreUpdate = restore;
    restore = () => {
      restoreUpdate();
      restoreFind();
    };
    await assert.rejects(
      Meteor.callAsync('pass.redeem', person.communityId, code, null),
      { error: 'pass-outcome-unknown' }
    );
    assert.equal(writes, 1);
    assert.equal(reads, 1, 'only the name read before the write');
    restore();
    restore = () => {};
    const stored = await People.findOneAsync(person._id);
    assert.ok(stored.visitId && stored.checkInAt && !stored.checkOutAt);
    // The same submission sent again (same expectation) changes nothing.
    assert.deepEqual(
      await Meteor.callAsync('pass.redeem', person.communityId, code, null),
      { status: 'already-in', name: `${person.firstName} ${person.lastName}` }
    );
    assert.equal(
      (await People.findOneAsync(person._id)).visitId,
      stored.visitId
    );
  });

  it('a concurrent issue that wins during the last collision is read back', async () => {
    passInternals.randomInt = () => A;
    let attempts = 0;
    restore = stub('updateAsync', async () => {
      attempts += 1;
      if (attempts === 5) {
        await realUpdate(person._id, { $set: { passCode: 'WINNER77' } });
      }
      throw passCodeDuplicate();
    });
    assert.deepEqual(await Meteor.callAsync('pass.issue', person._id), {
      code: 'WINN-ER77',
    });
    assert.equal(attempts, 5);
  });

  it('a failed read-back after an applied issue: pass-failed, then the same code', async () => {
    let reads = 0;
    restore = stub('findOneAsync', (...args) =>
      ++reads === 1 ? Promise.reject(new Error('read-back')) : realFind(...args)
    );
    await assert.rejects(Meteor.callAsync('pass.issue', person._id), {
      error: 'pass-failed',
    });
    const stored = (await realFind(person._id)).passCode;
    assert.match(stored, /^[0-9A-HJKMNP-TV-Z]{8}$/);
    const again = await Meteor.callAsync('pass.issue', person._id);
    assert.equal(again.code.replace('-', ''), stored);
  });

  it('a real duplicate-key error on another index is pass-failed, not retried', async () => {
    const realError = await People.insertAsync({ _id: person._id }).catch(
      (error) => error
    );
    assert.equal(realError.code, 11000);
    assert.equal('passCode' in (realError.keyPattern ?? {}), false);
    let attempts = 0;
    restore = stub('updateAsync', () => {
      attempts += 1;
      return Promise.reject(realError);
    });
    await assert.rejects(Meteor.callAsync('pass.issue', person._id), {
      error: 'pass-failed',
    });
    assert.equal(attempts, 1);
  });

  it('a failed index stops every pass method; check-in and check-out still work', async () => {
    const { code } = await Meteor.callAsync('pass.issue', person._id);
    await startPassIndex(() => Promise.reject(new Error('index failed')));
    try {
      const unavailable = { error: 'pass-unavailable' };
      await assert.rejects(
        Meteor.callAsync('pass.issue', person._id),
        unavailable
      );
      await assert.rejects(
        Meteor.callAsync('pass.resolve', person.communityId, code),
        unavailable
      );
      await assert.rejects(
        Meteor.callAsync('pass.redeem', person.communityId, code, null),
        unavailable
      );
      assert.equal(
        await Meteor.callAsync('attendance.checkIn', person._id, null),
        true
      );
      const { visitId } = await People.findOneAsync(person._id);
      await People.updateAsync(person._id, {
        $set: { checkInAt: new Date(Date.now() - 6000) },
      });
      assert.equal(
        await Meteor.callAsync('attendance.checkOut', person._id, visitId),
        true
      );
    } finally {
      await startPassIndex();
    }
  });
});
