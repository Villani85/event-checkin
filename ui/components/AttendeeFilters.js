// Labelled search and status filter for the attendee list.
import React from 'react';
import { STATUSES } from '../../imports/lib/attendee-filter';

const CONTROL =
  'min-h-[44px] min-w-0 rounded-lg border border-slate-300 bg-white px-3 text-[13px] focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-sky-300';

export const AttendeeFilters = ({ query, status, onQuery, onStatus }) => (
  <div className="mt-3 grid grid-cols-[minmax(0,1fr)_8.5rem] gap-2 sm:grid-cols-[minmax(0,1fr)_12rem]">
    <label className="grid gap-1">
      <span className="sr-only">Search attendees</span>
      <input
        type="search"
        value={query}
        onChange={(e) => onQuery(e.target.value)}
        placeholder="Search name, company or title"
        className={CONTROL}
      />
    </label>
    <label className="grid gap-1">
      <span className="sr-only">Filter attendees</span>
      <select
        value={status}
        onChange={(e) => onStatus(e.target.value)}
        className={CONTROL}
      >
        {STATUSES.map((s) => (
          <option key={s.value} value={s.value}>
            {s.label}
          </option>
        ))}
      </select>
    </label>
  </div>
);
