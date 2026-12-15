// Labelled native select (keyboard and screen readers for free); first option is the
// required default text. While events load the control says so instead of looking empty.
import React from 'react';

export const EventSelector = ({ communities, ready, value, onChange }) => (
  <div className="grid gap-1.5 sm:max-w-md">
    <label htmlFor="event" className="text-xs font-bold text-slate-600">
      Event
    </label>
    <select
      id="event"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-describedby="event-help"
      className="min-h-[44px] rounded-lg border border-slate-300 bg-white px-3 text-ink focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-sky-300"
    >
      <option value="">Select an event</option>
      {communities.map((community) => (
        <option key={community._id} value={community._id}>
          {community.name}
        </option>
      ))}
    </select>
    <p id="event-help" className="text-xs text-muted" aria-live="polite">
      {ready ? `${communities.length} events` : 'Loading events…'}
    </p>
  </div>
);
