// Pass rate limits through real DDP connections (server-side calls are not limited):
// 10 calls per method per connection per 10 s, invalid attempts counted, buckets separate,
// a refused call changes nothing. The wire errors are asserted by code, not by text.
import assert from 'node:assert/strict';
import { Meteor } from 'meteor/meteor';
import { DDP } from 'meteor/ddp-client';
import { People } from '../../people/people';
import '../startup/server/register-api';
import { startPassIndex } from '../api/pass/pass.methods';
import { resetAndSeed } from './helpers';

const LIMIT = 10;
const errorOf = (promise) =>
  promise.then(
    () => null,
    (error) => error.error
  );
const times = (n, fn) => Promise.all(Array.from({ length: n }, fn));
const wait = (ms) =>
  new Promise((done) => {
    setTimeout(done, ms);
  });

describe('pass rate limits', function passRateSuite() {
  this.timeout(60_000);
  let person;
  let code;
  let first;
  let second;

  beforeEach(async () => {
    await resetAndSeed();
    await startPassIndex();
    person = await People.findOneAsync({}, { sort: { lastName: 1 } });
    code = (await Meteor.callAsync('pass.issue', person._id)).code;
    first = DDP.connect(Meteor.absoluteUrl());
    second = DDP.connect(Meteor.absoluteUrl());
  });
  afterEach(() => {
    first.disconnect();
    second.disconnect();
  });

  it('counts invalid attempts and refuses the 11th call with too-many-requests (400 for Match)', async () => {
    const errors = await times(LIMIT, () =>
      errorOf(first.callAsync('pass.resolve', person.communityId, 'bad'))
    );
    errors.forEach((error) => assert.equal(error, 400));
    assert.equal(
      await errorOf(first.callAsync('pass.resolve', person.communityId, code)),
      'too-many-requests'
    );
  });

  it('keeps separate buckets per method and per connection', async () => {
    await times(LIMIT, () =>
      first.callAsync('pass.resolve', person.communityId, code)
    );
    const ready = await second.callAsync(
      'pass.resolve',
      person.communityId,
      code
    );
    assert.equal(ready.status, 'ready');
    assert.equal(
      (await first.callAsync('pass.redeem', person.communityId, code, null))
        .status,
      'checked-in'
    );
  });

  it('a refused redeem or issue changes nothing', async () => {
    await times(LIMIT, () =>
      first.callAsync('pass.redeem', person.communityId, 'ZZZZ-ZZZZ', null)
    );
    assert.equal(
      await errorOf(
        first.callAsync('pass.redeem', person.communityId, code, null)
      ),
      'too-many-requests'
    );
    assert.equal('visitId' in (await People.findOneAsync(person._id)), false);
    const fresh = await People.findOneAsync({ _id: { $ne: person._id } });
    await times(LIMIT, () => first.callAsync('pass.issue', 'no-such-person'));
    assert.equal(
      await errorOf(first.callAsync('pass.issue', fresh._id)),
      'too-many-requests'
    );
    assert.equal('passCode' in (await People.findOneAsync(fresh._id)), false);
  });

  it('allows calls again after the 10-second window', async () => {
    await times(LIMIT + 1, () =>
      errorOf(first.callAsync('pass.resolve', person.communityId, code))
    );
    await wait(10_500); // the limiter window is fixed at 10 s
    const answer = await first.callAsync(
      'pass.resolve',
      person.communityId,
      code
    );
    assert.equal(answer.status, 'ready');
  });
});
