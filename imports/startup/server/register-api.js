// Server API: methods and publications (server only, so no client simulation), plus the
// indexes (per-event queries, unique pass codes).
import '../../api/attendance/attendance.methods';
import '../../api/time/time.methods';
import { startPassIndex } from '../../api/pass/pass.methods';
import '../../api/communities/communities.publications';
import '../../api/people/people.publications';
import { People } from '../../../people/people';

// The pass index never rejects (a failure only disables the pass methods).
export const createIndexes = () =>
  Promise.all([People.createIndexAsync({ communityId: 1 }), startPassIndex()]);
