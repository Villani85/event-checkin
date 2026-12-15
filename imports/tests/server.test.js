// Meteor integration tests (meteortesting:mocha): run on the real server with MongoDB.
import assert from 'node:assert/strict';
import { Communities } from '../../communities/communities';
import { People } from '../../people/people';
import { loadInitialData } from '../../infra/initial-data';
import { resetAndSeed } from './helpers';

const EXPECTED_EVENTS = ['Challenge', 'Great Code', 'I love code'];
const EXPECTED_PEOPLE = 1131;

describe('Quave seed data', function seedDataSuite() {
  this.timeout(60_000);

  before(resetAndSeed);

  it('loads exactly the three original events', async () => {
    const names = (
      await Communities.find({}, { sort: { name: 1 } }).fetchAsync()
    ).map((c) => c.name);
    assert.deepEqual(names, EXPECTED_EVENTS);
  });

  it('loads every original person', async () => {
    assert.equal(await People.find().countAsync(), EXPECTED_PEOPLE);
  });

  it('keeps the original fields of a sample record', async () => {
    const gary = await People.findOneAsync({
      firstName: 'Gary',
      lastName: 'Stevens',
    });
    assert.ok(gary, 'sample person missing');
    assert.equal(gary.title, 'CIO');
    assert.equal(gary.companyName, "Tree's Atlanta");
  });

  it('links every person to an existing event', async () => {
    const eventIds = new Set(
      (await Communities.find().fetchAsync()).map((c) => c._id)
    );
    const people = await People.find(
      {},
      { fields: { communityId: 1 } }
    ).fetchAsync();
    assert.ok(people.length > 0, 'no people to check');
    assert.ok(people.every((p) => eventIds.has(p.communityId)));
  });

  it('does not duplicate data when seeding twice', async () => {
    await loadInitialData();
    assert.equal(await Communities.find().countAsync(), EXPECTED_EVENTS.length);
    assert.equal(await People.find().countAsync(), EXPECTED_PEOPLE);
  });
});
