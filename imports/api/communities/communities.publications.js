// Event names for the selector: only the name leaves the server.
import { Meteor } from 'meteor/meteor';
import { Communities } from '../../../communities/communities';

Meteor.publish('communities.all', () =>
  Communities.find({}, { fields: { name: 1 } })
);
