// People of one event, with only the fields the page shows. An unknown id publishes nothing.
import { Meteor } from 'meteor/meteor';
import { check, Match } from 'meteor/check';
import { People } from '../../../people/people';
import { isId } from '../attendance/attendance.validation';

export const PERSON_FIELDS = {
  firstName: 1,
  lastName: 1,
  title: 1,
  companyName: 1,
  communityId: 1,
  visitId: 1,
  checkInAt: 1,
  checkOutAt: 1,
};

Meteor.publish('people.byCommunity', (communityId) => {
  check(communityId, Match.Where(isId));
  return People.find({ communityId }, { fields: PERSON_FIELDS });
});
