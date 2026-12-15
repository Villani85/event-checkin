// The three event counts: three compact tiles on phones, cards with icon badges from sm.
// Values show "—" until the event's data is ready (unknown, not zero).
import React from 'react';

const TONES = {
  blue: {
    text: 'text-ink',
    wave: 'after:bg-brand-soft',
    badge: 'bg-brand-soft',
  },
  green: { text: 'text-ok', wave: 'after:bg-ok-soft', badge: 'bg-ok-soft' },
  amber: {
    text: 'text-warn',
    wave: 'after:bg-warn-soft',
    badge: 'bg-warn-soft',
  },
};

const Card = ({ label, value, caption, tone, icon }) => (
  <article
    className={`relative isolate min-h-[108px] overflow-hidden rounded-xl border border-line bg-white p-2.5 shadow-sm after:absolute after:-bottom-9 after:-right-[15%] after:-z-10 after:h-[70px] after:w-[85%] after:-rotate-[9deg] after:rounded-tl-[70%] sm:rounded-2xl sm:p-5 ${TONES[tone].wave}`}
  >
    <span
      aria-hidden="true"
      className={`absolute right-3 top-3 hidden h-7 w-7 place-items-center rounded-full text-sm font-extrabold sm:grid ${TONES[tone].badge} ${TONES[tone].text}`}
    >
      {icon}
    </span>
    <h3 className="pr-0 text-[11px] font-semibold leading-tight text-ink sm:pr-8 sm:text-sm">
      {label}
    </h3>
    <p
      className={`mt-2 text-3xl font-bold tabular-nums tracking-tight sm:text-5xl ${TONES[tone].text}`}
    >
      {value}
    </p>
    <p className="mt-1 hidden text-xs text-muted sm:block">{caption}</p>
  </article>
);

export const SummaryCards = ({ summary, registered }) => {
  const show = (n) => (summary ? n : '—');
  return (
    <section
      aria-label="Event summary"
      className="grid grid-cols-3 gap-2 sm:gap-4"
    >
      <Card
        label="Registered"
        value={show(registered)}
        caption="Total event registrations"
        tone="blue"
        icon="#"
      />
      <Card
        label="Currently present"
        value={show(summary?.presentCount)}
        caption="Checked in, not checked out"
        tone="green"
        icon="✓"
      />
      <Card
        label="Not checked in"
        value={show(summary?.notCheckedInCount)}
        caption="Never checked in"
        tone="amber"
        icon="◷"
      />
    </section>
  );
};
