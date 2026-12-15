// Attendance entry points, defined only on the server (imported by server/main.js): the
// visit id and the timestamps are always the server's. Each call is one atomic conditional
// update; true = exactly one person changed, false = valid no-op (double, replayed or
// too-early request, unknown person). Invalid arguments throw Match.Error.
import { Meteor } from 'meteor/meteor';
import { check, Match } from 'meteor/check';
import { Random } from 'meteor/random';
import { People } from '../../../people/people';
import { checkInUpdate, checkOutUpdate } from './attendance.service';
import { isId, isIdOrNull } from './attendance.validation';

const applyUpdate = async ({ selector, modifier }) =>
  (await People.updateAsync(selector, modifier)) === 1;

Meteor.methods({
  async 'attendance.checkIn'(personId, expectedPreviousVisitId) {
    check(personId, Match.Where(isId));
    check(expectedPreviousVisitId, Match.Where(isIdOrNull));
    return applyUpdate(
      checkInUpdate({
        personId,
        expectedPreviousVisitId,
        visitId: Random.id(),
        now: new Date(),
      })
    );
  },

  async 'attendance.checkOut'(personId, visitId) {
    check(personId, Match.Where(isId));
    check(visitId, Match.Where(isId));
    return applyUpdate(checkOutUpdate({ personId, visitId, now: new Date() }));
  },
});
