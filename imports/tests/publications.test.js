// Publications on the real server: only the fields the page needs, only the chosen event,
// nothing for an unknown id, and argument validation.
import assert from 'node:assert/strict';
import { Meteor } from 'meteor/meteor';
import { Communities } from '../../communities/communities';
import '../startup/server/register-api';
import { resetAndSeed } from './helpers';

const PERSON_KEYS = [
  '_id',
  'checkInAt',
  'checkOutAt',
  'communityId',
  'companyName',
  'firstName',
  'lastName',
  'title',
  'visitId',
];

// Runs a publication handler directly and returns the documents of its cursor.
const publish = async (name, ...args) => {
  const handler = Meteor.server.publish_handlers[name];
  const cursor = await handler.apply({ userId: null }, args);
  return cursor.fetchAsync();
};

describe('publications', function publicationsSuite() {
  this.timeout(60_000);
  before(resetAndSeed);

  it('communities.all publishes only names', async () => {
    const events = await publish('communities.all');
    assert.equal(events.length, 3);
    events.forEach((event) =>
      assert.deepEqual(Object.keys(event).sort(), ['_id', 'name'])
    );
  });

  it('people.byCommunity publishes only that event and only known fields', async () => {
    const event = await Communities.findOneAsync({ name: 'Challenge' });
    const people = await publish('people.byCommunity', event._id);
    assert.ok(people.length > 0);
    people.forEach((person) => {
      assert.equal(person.communityId, event._id);
      Object.keys(person).forEach((key) =>
        assert.ok(PERSON_KEYS.includes(key), key)
      );
    });
  });

  it('people.byCommunity publishes nothing for an unknown event', async () => {
    assert.deepEqual(await publish('people.byCommunity', 'no-such-event'), []);
  });

  it('people.byCommunity rejects operator objects and empty ids', async () => {
    await assert.rejects(publish('people.byCommunity', { $ne: null }), /Match/);
    await assert.rejects(publish('people.byCommunity', ''), /Match/);
  });
});
