// The home page: pick an event, then its live summary, company breakdown and people.
// Data comes from hooks (subscriptions + Minimongo); the server enforces every rule.
// Below xl the company panel comes before the long list; from xl it sits beside it.
import React, { useState } from 'react';
import { summarizeAttendance } from '../imports/api/attendance/attendance.service';
import { AppHeader } from './components/AppHeader';
import { EventSelector } from './components/EventSelector';
import { SummaryCards } from './components/SummaryCards';
import { CompanyBreakdown } from './components/CompanyBreakdown';
import { AttendeeList } from './components/AttendeeList';
import { useCommunities } from './hooks/useCommunities';
import { useEventPeople } from './hooks/useEventPeople';
import { useServerClock } from './hooks/useServerClock';

const Workspace = ({ communityId, eventName, clock }) => {
  const { ready, people } = useEventPeople(communityId);
  const summary = ready ? summarizeAttendance(people) : null;
  const selected = Boolean(communityId);
  return (
    <>
      <SummaryCards summary={summary} registered={people.length} />
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_260px]">
        <div className="xl:col-start-2 xl:row-start-1">
          <CompanyBreakdown
            selected={selected}
            summary={summary}
            registered={people.length}
          />
        </div>
        <div className="min-w-0 xl:col-start-1 xl:row-start-1">
          <AttendeeList
            key={communityId}
            communityId={communityId}
            eventName={eventName}
            selected={selected}
            ready={ready}
            people={people}
            clock={clock}
          />
        </div>
      </div>
    </>
  );
};

export const App = () => {
  const [communityId, setCommunityId] = useState('');
  const events = useCommunities();
  const clock = useServerClock();
  return (
    <div className="min-h-screen bg-canvas text-ink">
      <main className="mx-auto grid max-w-[1600px] gap-4 px-4 py-5 sm:gap-5 md:px-8 md:py-8">
        <AppHeader />
        <div className="rounded-2xl border border-line bg-white p-4">
          <EventSelector
            {...events}
            value={communityId}
            onChange={setCommunityId}
          />
        </div>
        <Workspace
          communityId={communityId}
          eventName={
            events.communities.find((event) => event._id === communityId)?.name
          }
          clock={clock}
        />
      </main>
    </div>
  );
};
