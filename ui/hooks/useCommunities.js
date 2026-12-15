// Events for the selector, sorted by name, and whether they have arrived yet.
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';
import { Communities } from '../../communities/communities';

export const useCommunities = () =>
  useTracker(() => {
    const ready = Meteor.subscribe('communities.all').ready();
    const communities = Communities.find({}, { sort: { name: 1 } }).fetch();
    return { ready, communities };
  }, []);
