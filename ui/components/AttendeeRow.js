// One registered person: a bordered card below xl (name, then the action, then the fields,
// so the button is reachable at once), a table-like row from xl (measured to fit next to
// the company panel). Labels are visible on cards and announced everywhere.
import React from 'react';
import { formatDateTime, fullName } from '../../imports/lib/format';
import { AttendanceAction } from './AttendanceAction';

export const ROW_GRID =
  'xl:grid xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_7.5rem_7.5rem_minmax(9rem,1.3fr)] xl:items-center xl:gap-3';

const initials = ({ firstName, lastName }) =>
  `${firstName?.[0] || ''}${lastName?.[0] || ''}`.toUpperCase();

const Field = ({ label, children, className = '' }) => (
  <div
    className={`order-3 flex gap-2 text-[13px] xl:order-none xl:block ${className}`}
  >
    <span className="w-20 shrink-0 text-xs text-muted xl:sr-only">{label}</span>
    <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
  </div>
);

const PASS_BUTTON =
  'min-h-[44px] w-full rounded-lg border border-line bg-white px-3 text-xs font-bold text-brand hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-sky-300 xl:min-h-[36px] xl:w-auto';

export const AttendeeRow = ({ person, clock, onPass }) => (
  <li
    className={`grid gap-2 rounded-xl border border-line p-3 md:grid-cols-2 md:gap-x-6 xl:rounded-none xl:border-0 xl:border-b xl:border-slate-100 xl:px-2 xl:last:border-b-0 ${ROW_GRID}`}
  >
    <div className="order-1 flex min-w-0 items-center gap-2 md:col-span-2 xl:order-none xl:col-span-1">
      <span
        aria-hidden="true"
        className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-soft text-[10px] font-extrabold text-brand"
      >
        {initials(person)}
      </span>
      <strong className="min-w-0 [overflow-wrap:anywhere]">
        {fullName(person)}
      </strong>
    </div>
    <Field label="Company">{person.companyName || 'N/A'}</Field>
    <Field label="Title">{person.title || 'N/A'}</Field>
    <Field label="Check-in" className="tabular-nums">
      {formatDateTime(person.checkInAt)}
    </Field>
    <Field label="Check-out" className="tabular-nums">
      {formatDateTime(person.checkOutAt)}
    </Field>
    <div className="order-2 grid gap-1 md:col-span-2 xl:order-none xl:col-span-1 xl:justify-items-end">
      <AttendanceAction person={person} clock={clock} />
      <button
        type="button"
        aria-label={`Pass ${fullName(person)}`}
        disabled={!clock.connected}
        onClick={(e) => onPass(person, e.currentTarget)}
        className={PASS_BUTTON}
      >
        Pass
      </button>
    </div>
  </li>
);
