// Local search and status filter over the selected event (mockup index.html:70-79).
// Totals and the company breakdown always use the full event, never the filtered rows.
const assert = require('node:assert/strict');
const { filterPeople, STATUSES } = require('../../imports/lib/attendee-filter');

const people = [
  {
    _id: 'a',
    firstName: 'Gary',
    lastName: 'Stevens',
    companyName: "Tree's Atlanta",
    title: 'CIO',
  },
  {
    _id: 'b',
    firstName: 'Abe',
    lastName: 'Lancolm',
    companyName: 'Pathable',
    checkInAt: new Date(1),
  },
  {
    _id: 'c',
    firstName: 'Ann',
    lastName: 'Lee',
    title: 'Engineer',
    checkInAt: new Date(1),
    checkOutAt: new Date(9),
  },
];
const ids = (rows) => rows.map((p) => p._id);

describe('attendee filter', () => {
  it('offers all, present, not checked in and checked out', () => {
    assert.deepEqual(
      STATUSES.map((s) => s.value),
      ['all', 'present', 'not-checked-in', 'checked-out']
    );
  });

  it('returns everyone with no query and status all', () => {
    assert.deepEqual(ids(filterPeople(people, { query: '', status: 'all' })), [
      'a',
      'b',
      'c',
    ]);
  });

  it('searches full name, company and title, ignoring case and spaces around', () => {
    assert.deepEqual(
      ids(filterPeople(people, { query: ' gary stev ', status: 'all' })),
      ['a']
    );
    assert.deepEqual(
      ids(filterPeople(people, { query: 'PATHABLE', status: 'all' })),
      ['b']
    );
    assert.deepEqual(
      ids(filterPeople(people, { query: 'engineer', status: 'all' })),
      ['c']
    );
  });

  it('filters by attendance status', () => {
    assert.deepEqual(
      ids(filterPeople(people, { query: '', status: 'present' })),
      ['b']
    );
    assert.deepEqual(
      ids(filterPeople(people, { query: '', status: 'not-checked-in' })),
      ['a']
    );
    assert.deepEqual(
      ids(filterPeople(people, { query: '', status: 'checked-out' })),
      ['c']
    );
  });

  it('combines search and status; an unknown status keeps everyone', () => {
    assert.deepEqual(
      ids(filterPeople(people, { query: 'a', status: 'present' })),
      ['b']
    );
    assert.deepEqual(ids(filterPeople(people, { query: '', status: 'nope' })), [
      'a',
      'b',
      'c',
    ]);
  });
});
