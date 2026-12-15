// Read-only server clock sample: the client times the check-out button on the server
// clock, never on the browser's alone (see ui/hooks/useServerClock.js).
import { Meteor } from 'meteor/meteor';

Meteor.methods({
  'time.now'() {
    return new Date();
  },
});
