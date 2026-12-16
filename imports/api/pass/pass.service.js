// Event pass rules as pure functions (no Meteor, no database): the code, its input rules
// and the updates and answers of the pass methods. Check-in by pass reuses the attendance
// rule (checkInUpdate), never a copy of it. See docs/PASS.md.
const {
  checkInUpdate,
  isPresent,
} = require('../attendance/attendance.service');
const { fullName } = require('../../lib/format');

// Crockford base32: no I, L, O, U, so a typed code is hard to misread.
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
const CODE_LENGTH = 8;
const MAX_RAW_LENGTH = 64;
const RAW_CHARS = /^[0-9A-Za-z -]*$/;
const CODE = /^[0-9A-HJKMNP-TV-Z]{8}$/;
const ALIASES = { O: '0', I: '1', L: '1' };

// randomInt(max) must be a uniform CSPRNG draw in 0..max-1 (crypto.randomInt on the server).
const generateCode = (randomInt) =>
  Array.from(
    { length: CODE_LENGTH },
    () => ALPHABET[randomInt(ALPHABET.length)]
  ).join('');

// Raw rules first (primitive ASCII string, bounded length), then spaces and hyphens out,
// ASCII upper case, aliases, exact pattern. null = invalid.
const normalizeCode = (raw) => {
  if (
    typeof raw !== 'string' ||
    raw.length > MAX_RAW_LENGTH ||
    !RAW_CHARS.test(raw)
  ) {
    return null;
  }
  const code = raw
    .replace(/[ -]/g, '')
    .toUpperCase()
    .replace(/[OIL]/g, (letter) => ALIASES[letter]);
  return CODE.test(code) ? code : null;
};

const formatCode = (code) => `${code.slice(0, 4)}-${code.slice(4)}`;

// An issued code is never overwritten.
const issueUpdate = ({ personId, passCode }) => ({
  selector: { _id: personId, passCode: { $exists: false } },
  modifier: { $set: { passCode } },
});

const isPassCodeDuplicate = (error) =>
  error?.code === 11000 && Boolean(error.keyPattern?.passCode);

const resolveAnswer = (person) => {
  if (!person) return { status: 'unknown' };
  const name = fullName(person);
  if (isPresent(person)) return { status: 'already-in', name };
  return {
    status: 'ready',
    name,
    expectedPreviousVisitId: person.visitId ?? null,
  };
};

// The check-in rule with the event and the code in place of the person id.
const redeemUpdate = ({
  communityId,
  passCode,
  expectedPreviousVisitId,
  visitId,
  now,
}) => {
  const { selector, modifier } = checkInUpdate({
    personId: null,
    expectedPreviousVisitId,
    visitId,
    now,
  });
  const { _id, ...rest } = selector;
  return { selector: { ...rest, communityId, passCode }, modifier };
};

// A failed conditional update proves only that the expectation no longer holds.
const noChangeAnswer = (person) =>
  person && isPresent(person)
    ? { status: 'already-in', name: fullName(person) }
    : { status: 'stale' };

module.exports = {
  ALPHABET,
  generateCode,
  normalizeCode,
  formatCode,
  issueUpdate,
  isPassCodeDuplicate,
  resolveAnswer,
  redeemUpdate,
  noChangeAnswer,
};
