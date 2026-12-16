// Event pass entry points, defined only on the server. Rules are in pass.service.js; each
// method checks its arguments, waits for the passCode index, then reads and writes as listed
// in docs/PASS.md. Database errors become a Meteor.Error that says on which side of the
// attendance write they happened, so no driver text (which may contain a code) is printed
// or sent. This is a convenience identifier, not authentication.
import crypto from 'node:crypto';
import { Meteor } from 'meteor/meteor';
import { check, Match } from 'meteor/check';
import { Random } from 'meteor/random';
import { DDPRateLimiter } from 'meteor/ddp-rate-limiter';
import { People } from '../../../people/people';
import { fullName } from '../../lib/format';
import { isId, isIdOrNull } from '../attendance/attendance.validation';
import {
  generateCode,
  normalizeCode,
  formatCode,
  issueUpdate,
  isPassCodeDuplicate,
  resolveAnswer,
  redeemUpdate,
  noChangeAnswer,
} from './pass.service';

const MAX_ISSUE_ATTEMPTS = 5;
const PERSON_FIELDS = {
  firstName: 1,
  lastName: 1,
  visitId: 1,
  checkInAt: 1,
  checkOutAt: 1,
};
const isCode = (raw) => normalizeCode(raw) !== null;

// The draw is replaceable only so the integration tests can force collisions.
export const passInternals = { randomInt: (max) => crypto.randomInt(max) };

// Started once at server start (register-api). Never rejects: a failure is recorded and
// the pass methods then refuse, while attendance keeps working.
let indexReady = Promise.resolve(false);
export const startPassIndex = (
  create = () =>
    People.createIndexAsync(
      { passCode: 1 },
      { unique: true, partialFilterExpression: { passCode: { $exists: true } } }
    )
) => {
  indexReady = Promise.resolve()
    .then(create)
    .then(
      () => true,
      () => false
    );
  return indexReady;
};

const requireIndex = async () => {
  if (!(await indexReady)) {
    throw new Meteor.Error('pass-unavailable', 'Passes are not available.');
  }
};

const failAs = (code) => (error) => {
  if (error instanceof Meteor.Error) throw error;
  throw new Meteor.Error(code, 'The pass operation failed.');
};

const codeOf = async (personId) =>
  People.findOneAsync(personId, { fields: { passCode: 1 } });

// One candidate per attempt; only a duplicate on the passCode index is retried, and only
// while the person still has no code (a concurrent issue may have won meanwhile).
const issueAttempt = async (personId, attemptsLeft) => {
  const passCode = generateCode(passInternals.randomInt);
  const { selector, modifier } = issueUpdate({ personId, passCode });
  try {
    await People.updateAsync(selector, modifier);
  } catch (error) {
    if (!isPassCodeDuplicate(error)) throw error;
    const person = await codeOf(personId);
    if (!person || person.passCode) return;
    if (attemptsLeft <= 1) {
      throw new Meteor.Error('pass-unavailable', 'No free pass code.');
    }
    await issueAttempt(personId, attemptsLeft - 1);
  }
};

const issuePass = async (personId) => {
  await issueAttempt(personId, MAX_ISSUE_ATTEMPTS);
  const person = await codeOf(personId);
  if (!person) return null;
  if (!person.passCode) {
    throw new Meteor.Error('pass-failed', 'The pass was not issued.');
  }
  return { code: formatCode(person.passCode) };
};

const findInScope = (scope) =>
  People.findOneAsync(scope, { fields: PERSON_FIELDS });

// The only attendance write of a pass check-in, with the expectation the client resolved.
const applyRedeem = async (scope, expectedPreviousVisitId, person) => {
  const { selector, modifier } = redeemUpdate({
    ...scope,
    expectedPreviousVisitId,
    visitId: Random.id(),
    now: new Date(),
  });
  if ((await People.updateAsync(selector, modifier)) === 1) {
    return { status: 'checked-in', name: fullName(person) };
  }
  return noChangeAnswer(await findInScope(scope));
};

Meteor.methods({
  async 'pass.issue'(personId) {
    check(personId, Match.Where(isId));
    await requireIndex();
    return issuePass(personId).catch(failAs('pass-failed'));
  },

  async 'pass.resolve'(communityId, code) {
    check(communityId, Match.Where(isId));
    check(code, Match.Where(isCode));
    await requireIndex();
    const scope = { communityId, passCode: normalizeCode(code) };
    const person = await findInScope(scope).catch(failAs('pass-failed'));
    return resolveAnswer(person);
  },

  async 'pass.redeem'(communityId, code, expectedPreviousVisitId) {
    check(communityId, Match.Where(isId));
    check(code, Match.Where(isCode));
    check(expectedPreviousVisitId, Match.Where(isIdOrNull));
    await requireIndex();
    const scope = { communityId, passCode: normalizeCode(code) };
    const person = await findInScope(scope).catch(failAs('pass-failed'));
    if (!person) return { status: 'stale' };
    return applyRedeem(scope, expectedPreviousVisitId, person).catch(
      failAs('pass-outcome-unknown')
    );
  },
});

// A demo guard against fast guessing from one connection, not authentication.
['pass.issue', 'pass.resolve', 'pass.redeem'].forEach((name) =>
  DDPRateLimiter.addRule(
    { type: 'method', name, connectionId: () => true },
    10,
    10_000
  )
);
