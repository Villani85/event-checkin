// Attendance methods on the real server and MongoDB: atomic conditional updates under
// double, concurrent and replayed requests, the 5-second rule, and argument validation.
import assert from 'node:assert/strict';
import { Meteor } from 'meteor/meteor';
import { People } from '../../people/people';
import '../startup/server/register-api';
import { resetAndSeed } from './helpers';

const checkIn = (id, previous) =>
  Meteor.callAsync('attendance.checkIn', id, previous);
const checkOut = (id, visitId) =>
  Meteor.callAsync('attendance.checkOut', id, visitId);
const load = (id) => People.findOneAsync(id);
// Moves the current check-in back in time instead of sleeping in the tests.
const ageCheckIn = (id, ms) =>
  People.updateAsync(id, { $set: { checkInAt: new Date(Date.now() - ms) } });
const countTrue = (results) => results.filter(Boolean).length;

describe('attendance methods', function attendanceSuite() {
  this.timeout(60_000);
  let personId;

  beforeEach(async () => {
    await resetAndSeed();
    personId = (await People.findOneAsync({}, { sort: { lastName: 1 } }))._id;
  });

  it('first check-in sets a new visit and a server date', async () => {
    assert.equal(await checkIn(personId, null), true);
    const person = await load(personId);
    assert.equal(typeof person.visitId, 'string');
    assert.ok(person.checkInAt instanceof Date);
    assert.equal('checkOutAt' in person, false);
  });

  it('a second check-in for the same visit changes nothing', async () => {
    await checkIn(personId, null);
    const before = await load(personId);
    assert.equal(await checkIn(personId, null), false);
    assert.deepEqual(await load(personId), before);
  });

  it('only one of ten concurrent first check-ins wins', async () => {
    const results = await Promise.all(
      Array.from({ length: 10 }, () => checkIn(personId, null))
    );
    assert.equal(countTrue(results), 1);
  });

  it('refuses check-out before 5 seconds and allows it after', async () => {
    await checkIn(personId, null);
    const { visitId } = await load(personId);
    await ageCheckIn(personId, 4000);
    assert.equal(await checkOut(personId, visitId), false);
    await ageCheckIn(personId, 5000);
    assert.equal(await checkOut(personId, visitId), true);
    assert.ok((await load(personId)).checkOutAt instanceof Date);
    assert.equal(await checkOut(personId, visitId), false);
  });

  it('re-entry starts a new visit; a replayed old request does nothing', async () => {
    await checkIn(personId, null);
    const first = await load(personId);
    await ageCheckIn(personId, 5000);
    await checkOut(personId, first.visitId);

    assert.equal(await checkIn(personId, null), false);
    const reentries = await Promise.all(
      Array.from({ length: 5 }, () => checkIn(personId, first.visitId))
    );
    assert.equal(countTrue(reentries), 1);

    const second = await load(personId);
    assert.notEqual(second.visitId, first.visitId);
    assert.equal('checkOutAt' in second, false);
    assert.equal(await checkIn(personId, first.visitId), false);
  });

  it('a late check-out of the old visit never closes the new one', async () => {
    await checkIn(personId, null);
    const first = await load(personId);
    await ageCheckIn(personId, 5000);
    await checkOut(personId, first.visitId);
    await checkIn(personId, first.visitId);
    await ageCheckIn(personId, 5000);
    assert.equal(await checkOut(personId, first.visitId), false);
    assert.equal('checkOutAt' in (await load(personId)), false);
  });

  it('an unknown person is a no-op', async () => {
    assert.equal(await checkIn('no-such-person', null), false);
    assert.equal(await checkOut('no-such-person', 'v'), false);
  });

  it('rejects invalid arguments and MongoDB operator objects', async () => {
    const bad = [
      [{ $ne: null }, null],
      ['', null],
      [42, null],
      [personId, { $exists: true }],
      [personId, ''],
    ];
    await Promise.all(
      bad.map(([id, previous]) =>
        assert.rejects(checkIn(id, previous), /Match/)
      )
    );
    await assert.rejects(checkOut(personId, null), /Match/);
    await assert.rejects(checkOut({ $gt: '' }, 'v'), /Match/);
  });
});

describe('server clock', () => {
  it('time.now returns the server date', async () => {
    const before = Date.now();
    const now = await Meteor.callAsync('time.now');
    assert.ok(now instanceof Date);
    assert.ok(now.getTime() >= before && now.getTime() <= Date.now());
  });
});
