// Present people grouped by company, as labelled bars (the number is always written out),
// with explicit states: no event, loading, nobody present. Footer: checked-out people.
import React, { useState } from 'react';
import { withBarWidths } from '../../imports/lib/company-bars';

// Below xl only the first companies show, with an explicit button for the rest, so the
// attendee list stays near the top on phones.
const SHORT_LIST = 3;

const Bar = ({ name, count, width, extra }) => (
  <li className={`mt-4 ${extra ? 'hidden xl:block' : ''}`}>
    <div className="flex items-center justify-between gap-2 text-xs">
      <span className="break-words">
        <span>{name}</span>
        {name === 'N/A' && <span className="text-muted"> · no company</span>}
      </span>
      <strong className="tabular-nums">{count}</strong>
    </div>
    <div
      aria-hidden="true"
      className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-100"
    >
      <div
        className="h-full rounded-full bg-gradient-to-r from-green-600 to-green-400"
        style={{ width: `${width}%` }}
      />
    </div>
  </li>
);

const stateText = ({ selected, summary }) => {
  if (!selected) return 'Select an event to see who is in.';
  if (!summary) return 'Loading…';
  return summary.companies.length ? null : 'Nobody is in the event right now.';
};

const CompanyBars = ({ companies }) => {
  const [expanded, setExpanded] = useState(false);
  return (
    <>
      <ul className="sm:grid sm:grid-cols-2 sm:gap-x-6 xl:block">
        {withBarWidths(companies).map((company, i) => (
          <Bar
            key={company.name}
            {...company}
            extra={!expanded && i >= SHORT_LIST}
          />
        ))}
      </ul>
      {companies.length > SHORT_LIST && (
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={
            expanded
              ? 'Show fewer companies'
              : `Show all ${companies.length} companies`
          }
          onClick={() => setExpanded(!expanded)}
          className="absolute right-3 top-3 min-h-[44px] px-1 text-xs font-bold text-brand underline sm:right-4 xl:hidden"
        >
          {expanded ? 'Show fewer' : `Show all ${companies.length}`}
        </button>
      )}
    </>
  );
};

export const CompanyBreakdown = ({ selected, summary, registered }) => {
  const text = stateText({ selected, summary });
  const checkedOut = summary
    ? registered - summary.presentCount - summary.notCheckedInCount
    : '—';
  return (
    <section
      aria-labelledby="companies-title"
      className="relative rounded-2xl border border-line bg-white p-4 shadow-sm sm:p-5"
    >
      <h2 id="companies-title" className="font-semibold tracking-tight">
        Attendees by company
      </h2>
      <p className="mt-1 text-xs text-muted">Currently present</p>
      {text ? (
        <p className="mt-4 text-sm text-muted">{text}</p>
      ) : (
        <CompanyBars companies={summary.companies} />
      )}
      <p className="mt-4 flex justify-between border-t border-line pt-3 text-xs text-muted">
        <span>Checked out</span>
        <strong className="tabular-nums text-ink">{checkedOut}</strong>
      </p>
    </section>
  );
};
