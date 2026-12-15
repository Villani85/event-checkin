// Server API: methods and publications (server only, so no client simulation), plus the
// index used by every per-event query.
import '../../api/attendance/attendance.methods';
import '../../api/time/time.methods';
import '../../api/communities/communities.publications';
import '../../api/people/people.publications';
import { People } from '../../../people/people';

export const createIndexes = () => People.createIndexAsync({ communityId: 1 });
