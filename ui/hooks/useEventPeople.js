// People of the selected event. Reads Minimongo with the local selector { communityId } and
// returns no rows until the new subscription is ready, so the list and the summary never
// show people of the previous event (stopping a subscription does not empty Minimongo).
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { People } from '../../people/people';

const NOTHING = { ready: false, people: [] };
const SORT = { firstName: 1, lastName: 1, _id: 1 };

export const useEventPeople = (communityId) =>
  useTracker(() => {
    if (!communityId) return NOTHING;
    const handle = Meteor.subscribe('people.byCommunity', communityId);
    if (!handle.ready()) return NOTHING;
    return {
      ready: true,
      people: People.find({ communityId }, { sort: SORT }).fetch(),
    };
  }, [communityId]);
