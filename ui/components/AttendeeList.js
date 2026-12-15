// Registered people of the selected event with local search and status filter, or the
// reason there are none. App remounts it on event change, which clears the filters.
import React, { useState } from 'react';
import { filterPeople } from '../../imports/lib/attendee-filter';
import { AttendeeRow, ROW_GRID } from './AttendeeRow';
import { AttendeeFilters } from './AttendeeFilters';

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

const Rows = ({ rows, clock }) => (
  <>
    <TableHeader />
    <ul
      aria-label="Registered people"
      className="mt-3 grid gap-2 xl:mt-1 xl:gap-0"
    >
      {rows.map((person) => (
        <AttendeeRow key={person._id} person={person} clock={clock} />
      ))}
    </ul>
  </>
);

export const AttendeeList = ({ selected, ready, people, clock }) => {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const rows = filterPeople(people, { query, status });
  return (
    <section
      aria-labelledby="attendees-title"
      className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5"
    >
      <h2 id="attendees-title" className="font-semibold tracking-tight">
        Attendees
      </h2>
      <p className="mt-1 text-xs text-muted" aria-live="polite">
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
      {ready && rows.length > 0 ? (
        <Rows rows={rows} clock={clock} />
      ) : (
        <p className="py-9 text-center text-sm text-muted">
          {emptyText({ selected, ready, total: people.length })}
        </p>
      )}
    </section>
  );
};
