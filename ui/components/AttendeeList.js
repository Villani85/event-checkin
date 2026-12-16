// Registered people of the selected event with local search and status filter, or the
// reason there are none, plus the pass form and dialog. App remounts it on event change.
import React, { useRef, useState } from 'react';
import { filterPeople } from '../../imports/lib/attendee-filter';
import { AttendeeRow, ROW_GRID } from './AttendeeRow';
import { AttendeeFilters } from './AttendeeFilters';
import { PassCheckIn } from './PassCheckIn';
import { PassDialog } from './PassDialog';

const HEADERS = ['Name', 'Company', 'Title', 'Check-in', 'Check-out', 'Action'];

const emptyText = ({ selected, ready, total }) => {
  if (!selected) return 'Select an event to see attendees.';
  if (!ready) return 'Loading attendees…';
  return total
    ? 'No attendee matches the search.'
    : 'Nobody is registered for this event.';
};

const TableHeader = () => (
  <div
    aria-hidden="true"
    className={`mt-4 hidden rounded-lg bg-slate-100 px-2 py-3 text-[10px] font-semibold uppercase tracking-wide text-slate-600 ${ROW_GRID}`}
  >
    {HEADERS.map((header) => (
      <span key={header} className={header === 'Action' ? 'text-right' : ''}>
        {header}
      </span>
    ))}
  </div>
);

const Rows = ({ rows, clock, onPass }) => (
  <>
    <TableHeader />
    <ul
      aria-label="Registered people"
      className="mt-3 grid gap-2 xl:mt-1 xl:gap-0"
    >
      {rows.map((person) => (
        <AttendeeRow
          key={person._id}
          person={person}
          clock={clock}
          onPass={onPass}
        />
      ))}
    </ul>
  </>
);

const RowsOrReason = ({ selected, ready, rows, total, clock, onPass }) =>
  ready && rows.length > 0 ? (
    <Rows rows={rows} clock={clock} onPass={onPass} />
  ) : (
    <p className="py-9 text-center text-sm text-muted">
      {emptyText({ selected, ready, total })}
    </p>
  );

// One pass dialog at a time; closing it returns focus to the row's Pass button.
const usePassDialog = () => {
  const [person, setPerson] = useState(null);
  const opener = useRef(null);
  return {
    person,
    open: (who, button) => {
      opener.current = button;
      setPerson(who);
    },
    close: () => {
      setPerson(null);
      opener.current?.focus();
    },
  };
};

// Count, search and status filter, then the rows. App remounts the list per event,
// which clears the filters.
const FilteredPeople = ({ selected, ready, people, clock, onPass }) => {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const rows = filterPeople(people, { query, status });
  return (
    <>
      <p className="mt-2 text-xs text-muted" aria-live="polite">
        {ready ? `${rows.length} of ${people.length} registered` : ''}
      </p>
      {ready && (
        <AttendeeFilters
          query={query}
          status={status}
          onQuery={setQuery}
          onStatus={setStatus}
        />
      )}
      <RowsOrReason
        {...{ selected, ready, rows, clock, onPass }}
        total={people.length}
      />
    </>
  );
};

export const AttendeeList = (props) => {
  const { selected, ready, people, clock, communityId, eventName } = props;
  const pass = usePassDialog();
  return (
    <section
      aria-labelledby="attendees-title"
      className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5"
    >
      <h2 id="attendees-title" className="font-semibold tracking-tight">
        Attendees
      </h2>
      {selected && (
        <PassCheckIn
          eventId={communityId}
          ready={ready}
          connected={clock.connected}
        />
      )}
      <FilteredPeople
        {...{ selected, ready, people, clock }}
        onPass={pass.open}
      />
      {pass.person && (
        <PassDialog
          person={pass.person}
          eventName={eventName}
          onClose={pass.close}
        />
      )}
    </section>
  );
};
