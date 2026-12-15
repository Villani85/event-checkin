// Display helpers: dates as MM/DD/YYYY, HH:mm in the browser's local time, or N/A.
const assert = require('node:assert/strict');
const { formatDateTime, fullName } = require('../../imports/lib/format');

describe('formatDateTime', () => {
  it('formats a local date as MM/DD/YYYY, HH:mm with leading zeros', () => {
    assert.equal(
      formatDateTime(new Date(2026, 0, 5, 9, 7)),
      '01/05/2026, 09:07'
    );
  });

  it('uses the 24-hour clock', () => {
    assert.equal(
      formatDateTime(new Date(2026, 11, 31, 23, 59, 59)),
      '12/31/2026, 23:59'
    );
  });

  it('shows N/A for a missing or invalid date', () => {
    assert.equal(formatDateTime(undefined), 'N/A');
    assert.equal(formatDateTime(null), 'N/A');
    assert.equal(formatDateTime(new Date('not a date')), 'N/A');
  });
});

describe('fullName', () => {
  it('joins first and last name', () => {
    assert.equal(
      fullName({ firstName: 'Gary', lastName: 'Stevens' }),
      'Gary Stevens'
    );
  });

  it('skips a missing part instead of printing "undefined"', () => {
    assert.equal(fullName({ firstName: 'Gary' }), 'Gary');
    assert.equal(fullName({ lastName: 'Stevens' }), 'Stevens');
  });
});
