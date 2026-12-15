// Attendance rules as pure functions (no Meteor, no database): states, the 5-second rule,
// the atomic conditional updates used by the methods, and the event summary.
// See docs/ARCHITECTURE.md for why each selector is enough under concurrency.
const CHECK_OUT_DELAY_MS = 5000;
const NO_COMPANY = 'N/A';

const isPresent = (person) => Boolean(person.checkInAt) && !person.checkOutAt;
const isNotCheckedIn = (person) => !person.checkInAt;

// Milliseconds until check-out is allowed (check-in + 5000 ms) on the given server time;
// 0 when already allowed. A time behind the check-in waits longer, never less.
const checkOutDelayMs = (checkInAt, serverNow) =>
  Math.max(0, checkInAt.getTime() + CHECK_OUT_DELAY_MS - serverNow.getTime());

// First visit when expectedPreviousVisitId is null, otherwise re-entry from that
// checked-out visit. A double or replayed request no longer matches.
const checkInUpdate = ({ personId, expectedPreviousVisitId, visitId, now }) => {
  const $set = { visitId, checkInAt: now };
  if (expectedPreviousVisitId === null) {
    return {
      selector: {
        _id: personId,
        visitId: { $exists: false },
        checkInAt: { $exists: false },
      },
      modifier: { $set },
    };
  }
  return {
    selector: {
      _id: personId,
      visitId: expectedPreviousVisitId,
      checkOutAt: { $exists: true },
    },
    modifier: { $set, $unset: { checkOutAt: '' } },
  };
};

// Closes only the open visit with that id, and only 5 s after its check-in.
const checkOutUpdate = ({ personId, visitId, now }) => ({
  selector: {
    _id: personId,
    visitId,
    checkOutAt: { $exists: false },
    checkInAt: { $lte: new Date(now.getTime() - CHECK_OUT_DELAY_MS) },
  },
  modifier: { $set: { checkOutAt: now } },
});

const companyOf = (person) => person.companyName?.trim() || NO_COMPANY;

// Present count, present people grouped by company (largest first, then by name, people
// without a company last so 'N/A' never reads as the leading company),
// and people who never checked in. Checked-out people are in neither count.
const summarizeAttendance = (people) => {
  const present = people.filter(isPresent);
  const counts = new Map();
  present.forEach((person) => {
    const name = companyOf(person);
    counts.set(name, (counts.get(name) || 0) + 1);
  });
  const companies = [...counts]
    .map(([name, count]) => ({ name, count }))
    .sort(
      (a, b) =>
        (a.name === NO_COMPANY) - (b.name === NO_COMPANY) ||
        b.count - a.count ||
        a.name.localeCompare(b.name)
    );
  return {
    presentCount: present.length,
    notCheckedInCount: people.filter(isNotCheckedIn).length,
    companies,
  };
};

module.exports = {
  CHECK_OUT_DELAY_MS,
  isPresent,
  isNotCheckedIn,
  checkOutDelayMs,
  checkInUpdate,
  checkOutUpdate,
  summarizeAttendance,
};
