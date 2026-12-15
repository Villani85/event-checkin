// Attendance rules as pure functions: states, the 5-second rule, the atomic conditional
// updates (selector + modifier) and the event summary. See docs/ARCHITECTURE.md.
const assert = require('node:assert/strict');
const {
  CHECK_OUT_DELAY_MS,
  isPresent,
  isNotCheckedIn,
  checkOutDelayMs,
  checkInUpdate,
  checkOutUpdate,
  summarizeAttendance,
} = require('../../imports/api/attendance/attendance.service');

const at = (ms) => new Date(Date.UTC(2026, 11, 15, 10, 0, 0) + ms);
const NEVER = { _id: 'p1' };
const PRESENT = { _id: 'p2', visitId: 'v1', checkInAt: at(0) };
const LEFT = { ...PRESENT, _id: 'p3', checkOutAt: at(9000) };

describe('attendance states', () => {
  it('present = checked in and not checked out', () => {
    assert.equal(isPresent(PRESENT), true);
    assert.equal(isPresent(NEVER), false);
    assert.equal(isPresent(LEFT), false);
  });

  it('not checked in = no check-in date at all', () => {
    assert.equal(isNotCheckedIn(NEVER), true);
    assert.equal(isNotCheckedIn(PRESENT), false);
    assert.equal(isNotCheckedIn(LEFT), false);
  });
});

describe('checkOutDelayMs', () => {
  it('is 5000 ms right after check-in', () => {
    assert.equal(CHECK_OUT_DELAY_MS, 5000);
    assert.equal(checkOutDelayMs(at(0), at(0)), 5000);
  });

  it('counts down on the server clock', () => {
    assert.equal(checkOutDelayMs(at(0), at(4999)), 1);
    assert.equal(checkOutDelayMs(at(0), at(5000)), 0);
    assert.equal(checkOutDelayMs(at(0), at(60_000)), 0);
  });

  it('waits until check-in + 5000 ms even when the estimate is behind the check-in', () => {
    assert.equal(checkOutDelayMs(at(0), at(-3000)), 8000);
  });
});

describe('checkInUpdate', () => {
  const now = at(0);

  it('first visit: only if the person has never checked in', () => {
    const { selector, modifier } = checkInUpdate({
      personId: 'p1',
      expectedPreviousVisitId: null,
      visitId: 'new',
      now,
    });
    assert.deepEqual(selector, {
      _id: 'p1',
      visitId: { $exists: false },
      checkInAt: { $exists: false },
    });
    assert.deepEqual(modifier, { $set: { visitId: 'new', checkInAt: now } });
  });

  it('re-entry: only from that checked-out visit, and removes the check-out date', () => {
    const { selector, modifier } = checkInUpdate({
      personId: 'p3',
      expectedPreviousVisitId: 'v1',
      visitId: 'new',
      now,
    });
    assert.deepEqual(selector, {
      _id: 'p3',
      visitId: 'v1',
      checkOutAt: { $exists: true },
    });
    assert.deepEqual(modifier, {
      $set: { visitId: 'new', checkInAt: now },
      $unset: { checkOutAt: '' },
    });
  });
});

describe('checkOutUpdate', () => {
  it('closes only that open visit, and only 5000 ms after its check-in', () => {
    const now = at(20_000);
    const { selector, modifier } = checkOutUpdate({
      personId: 'p2',
      visitId: 'v1',
      now,
    });
    assert.deepEqual(selector, {
      _id: 'p2',
      visitId: 'v1',
      checkOutAt: { $exists: false },
      checkInAt: { $lte: at(15_000) },
    });
    assert.deepEqual(modifier, { $set: { checkOutAt: now } });
  });
});

describe('summarizeAttendance', () => {
  it('is all zeros for an empty event', () => {
    assert.deepEqual(summarizeAttendance([]), {
      presentCount: 0,
      notCheckedInCount: 0,
      companies: [],
    });
  });

  it('counts present people by company, with N/A last for a missing company', () => {
    const people = [
      { ...PRESENT, _id: 'a', companyName: 'Trulia' },
      { ...PRESENT, _id: 'b', companyName: 'Trulia' },
      { ...PRESENT, _id: 'c' },
      { ...PRESENT, _id: 'd', companyName: null },
      { ...PRESENT, _id: 'e', companyName: '  ' },
      { ...PRESENT, _id: 'f', companyName: 'Acme' },
      { ...LEFT, _id: 'g', companyName: 'Trulia' },
      { ...NEVER, _id: 'h', companyName: 'Trulia' },
      { ...NEVER, _id: 'i' },
    ];
    assert.deepEqual(summarizeAttendance(people), {
      presentCount: 6,
      notCheckedInCount: 2,
      companies: [
        { name: 'Trulia', count: 2 },
        { name: 'Acme', count: 1 },
        { name: 'N/A', count: 3 },
      ],
    });
  });

  it('orders companies with the same count by name', () => {
    const people = [
      { ...PRESENT, _id: 'a', companyName: 'Zeta' },
      { ...PRESENT, _id: 'b', companyName: 'Alfa' },
    ];
    assert.deepEqual(
      summarizeAttendance(people).companies.map((c) => c.name),
      ['Alfa', 'Zeta']
    );
  });
});
