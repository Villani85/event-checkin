// Method arguments: ids are non-empty strings; nothing else (no objects, so no Mongo operators).
const assert = require('node:assert/strict');
const {
  isId,
  isIdOrNull,
} = require('../../imports/api/attendance/attendance.validation');

const NOT_IDS = [
  undefined,
  '',
  '   ',
  42,
  {},
  { $ne: null },
  ['a'],
  'x'.repeat(65),
];

describe('attendance argument validation', () => {
  it('accepts a non-empty id string', () => {
    assert.equal(isId('abc123'), true);
    assert.equal(isIdOrNull('abc123'), true);
  });

  it('accepts null only where a previous visit may be missing', () => {
    assert.equal(isIdOrNull(null), true);
    assert.equal(isId(null), false);
  });

  it('refuses empty strings, numbers, arrays, operator objects and huge strings', () => {
    NOT_IDS.forEach((value) => {
      assert.equal(isId(value), false, JSON.stringify(value));
      assert.equal(isIdOrNull(value), false, JSON.stringify(value));
    });
  });
});
