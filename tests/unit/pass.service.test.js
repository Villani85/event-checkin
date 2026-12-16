// Event pass rules as pure functions: code alphabet and generation, raw input validation and
// normalisation, display format, and the answers and updates of the pass methods.
// See docs/PASS.md.
const assert = require('node:assert/strict');
const {
  ALPHABET,
  generateCode,
  normalizeCode,
  formatCode,
  issueUpdate,
  resolveAnswer,
  redeemUpdate,
  noChangeAnswer,
  isPassCodeDuplicate,
} = require('../../imports/api/pass/pass.service');
const {
  checkInUpdate,
} = require('../../imports/api/attendance/attendance.service');

const at = (ms) => new Date(Date.UTC(2026, 11, 16, 10, 0, 0) + ms);
const ADA = { firstName: 'Ada', lastName: 'Lovelace' };

describe('pass code', () => {
  it('uses the 32-symbol Crockford alphabet, without I, L, O and U', () => {
    assert.equal(ALPHABET, '0123456789ABCDEFGHJKMNPQRSTVWXYZ');
    assert.equal(new Set(ALPHABET).size, 32);
  });

  it('draws 8 symbols, each from a uniform draw in 0..31', () => {
    const draws = [0, 31, 7, 8, 17, 18, 26, 27];
    const asked = [];
    const code = generateCode((max) => {
      asked.push(max);
      return draws[asked.length - 1];
    });
    assert.equal(code, '0Z78HJTV');
    assert.deepEqual(asked, Array(8).fill(32));
  });

  it('formats as XXXX-XXXX', () => {
    assert.equal(formatCode('7K3MQ9TD'), '7K3M-Q9TD');
  });
});

describe('pass code input', () => {
  it('accepts the formatted code, lower case, spaces and hyphens', () => {
    assert.equal(normalizeCode('7K3M-Q9TD'), '7K3MQ9TD');
    assert.equal(normalizeCode(' 7k3m q9td '), '7K3MQ9TD');
    assert.equal(normalizeCode('7K-3M-Q9-TD'), '7K3MQ9TD');
  });

  it('maps the Crockford aliases O to 0 and I, L to 1', () => {
    assert.equal(normalizeCode('o1il-QQQQ'), '0111QQQQ');
  });

  it('rejects anything that is not a primitive string', () => {
    [
      null,
      undefined,
      12345678,
      ['7K3MQ9TD'],
      { $ne: null },
      Object('7K3MQ9TD'),
    ].forEach((raw) => assert.equal(normalizeCode(raw), null));
  });

  it('rejects other whitespace and non-ASCII before normalising', () => {
    [
      '7K3MQ9TD\n',
      '7K3M\r\nQ9TD',
      '7K3M\tQ9TD',
      '7K3M Q9TD',
      '7K3MQ9Tß',
      '7K3MQ9Tı',
      '7K3M_Q9TD',
    ].forEach((raw) =>
      assert.equal(normalizeCode(raw), null, JSON.stringify(raw))
    );
  });

  it('rejects a raw value longer than 64 characters, even if it would normalise', () => {
    assert.equal(normalizeCode(`${'-'.repeat(56)}7K3MQ9TD`), '7K3MQ9TD');
    assert.equal(normalizeCode(`${'-'.repeat(57)}7K3MQ9TD`), null);
  });

  it('rejects empty, short, long and forbidden letters after normalising', () => {
    ['', '   ', '7K3MQ9T', '7K3MQ9TDX', '7K3MQ9TU'].forEach((raw) =>
      assert.equal(normalizeCode(raw), null, JSON.stringify(raw))
    );
  });
});

describe('pass issue', () => {
  it('sets a code only on a person who has none', () => {
    assert.deepEqual(issueUpdate({ personId: 'p1', passCode: '7K3MQ9TD' }), {
      selector: { _id: 'p1', passCode: { $exists: false } },
      modifier: { $set: { passCode: '7K3MQ9TD' } },
    });
  });

  it('recognises only a duplicate key on the passCode index', () => {
    assert.equal(
      isPassCodeDuplicate({ code: 11000, keyPattern: { passCode: 1 } }),
      true
    );
    assert.equal(
      isPassCodeDuplicate({ code: 11000, keyPattern: { _id: 1 } }),
      false
    );
    assert.equal(isPassCodeDuplicate({ code: 11000 }), false);
    assert.equal(isPassCodeDuplicate(new Error('x')), false);
    assert.equal(isPassCodeDuplicate(undefined), false);
  });
});

describe('pass resolve', () => {
  it('unknown when no person has the code in this event', () => {
    assert.deepEqual(resolveAnswer(undefined), { status: 'unknown' });
  });

  it('already-in when the person is present', () => {
    const person = { ...ADA, visitId: 'v1', checkInAt: at(0) };
    assert.deepEqual(resolveAnswer(person), {
      status: 'already-in',
      name: 'Ada Lovelace',
    });
  });

  it('ready with null as expectation for a first visit', () => {
    assert.deepEqual(resolveAnswer({ ...ADA }), {
      status: 'ready',
      name: 'Ada Lovelace',
      expectedPreviousVisitId: null,
    });
  });

  it('ready with the closed visit as expectation for a re-entry', () => {
    const person = {
      ...ADA,
      visitId: 'v1',
      checkInAt: at(0),
      checkOutAt: at(9000),
    };
    assert.deepEqual(resolveAnswer(person).expectedPreviousVisitId, 'v1');
  });
});

describe('pass redeem', () => {
  const args = (expectedPreviousVisitId) => ({
    communityId: 'c1',
    passCode: '7K3MQ9TD',
    expectedPreviousVisitId,
    visitId: 'v2',
    now: at(0),
  });

  [null, 'v1'].forEach((expected) => {
    it(`reuses the check-in rule with the event and the code instead of the id (${expected})`, () => {
      const base = checkInUpdate({
        personId: 'x',
        expectedPreviousVisitId: expected,
        visitId: 'v2',
        now: at(0),
      });
      const { _id, ...rest } = base.selector;
      assert.deepEqual(redeemUpdate(args(expected)), {
        selector: { ...rest, communityId: 'c1', passCode: '7K3MQ9TD' },
        modifier: base.modifier,
      });
    });
  });

  it('after no change: already-in only if the person is present now, else stale', () => {
    assert.deepEqual(
      noChangeAnswer({ ...ADA, visitId: 'v1', checkInAt: at(0) }),
      {
        status: 'already-in',
        name: 'Ada Lovelace',
      }
    );
    assert.deepEqual(
      noChangeAnswer({
        ...ADA,
        visitId: 'v1',
        checkInAt: at(0),
        checkOutAt: at(1),
      }),
      { status: 'stale' }
    );
    assert.deepEqual(noChangeAnswer(undefined), { status: 'stale' });
  });
});
