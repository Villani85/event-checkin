// Shared setup for the Meteor integration tests: refuse anything but a dedicated local
// test database, then reset it to the original Quave seed.
import assert from 'node:assert/strict';
import { Meteor } from 'meteor/meteor';
import { Communities } from '../../communities/communities';
import { People } from '../../people/people';
import { loadInitialData } from '../../infra/initial-data';
import { isDesignatedTestDatabase } from './test-database';

export const assertTestDatabase = () => {
  assert.ok(Meteor.isTest, 'not running in test mode');
  assert.ok(
    isDesignatedTestDatabase(process.env),
    'refusing to run destructive tests: MONGO_URL must equal TEST_MONGO_URL, a local *_test database'
  );
};

export const resetAndSeed = async () => {
  assertTestDatabase();
  await Communities.removeAsync({});
  await People.removeAsync({});
  await loadInitialData();
};
