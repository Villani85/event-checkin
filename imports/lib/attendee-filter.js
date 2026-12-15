// Local search and status filter for the attendee list (pure). Only the visible rows are
// filtered: totals and the company breakdown keep using the whole event.
const {
  isPresent,
  isNotCheckedIn,
} = require('../api/attendance/attendance.service');
const { fullName } = require('./format');

const STATUSES = [
  { value: 'all', label: 'All attendees', test: () => true },
  { value: 'present', label: 'Currently present', test: isPresent },
  { value: 'not-checked-in', label: 'Not checked in', test: isNotCheckedIn },
  {
    value: 'checked-out',
    label: 'Checked out',
    test: (p) => Boolean(p.checkOutAt),
  },
];

const searchable = (person) =>
  [fullName(person), person.companyName, person.title]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

const filterPeople = (people, { query, status }) => {
  const needle = query.trim().toLowerCase();
  const { test } = STATUSES.find((s) => s.value === status) || STATUSES[0];
  return people.filter(
    (person) => test(person) && searchable(person).includes(needle)
  );
};

module.exports = { STATUSES, filterPeople };
