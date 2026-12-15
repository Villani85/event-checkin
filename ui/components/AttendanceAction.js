// The row's single action: "Check-in {name}" when the person is not present, "Check-out
// {name}" once the visit is 5 s old on the current server sample. Both send the ids the
// server needs for its conditional update. Disabled while offline; a false answer is a
// no-op, shown neutrally, and the clock is sampled again.
import React from 'react';
import { isPresent } from '../../imports/api/attendance/attendance.service';
import { fullName } from '../../imports/lib/format';
import { useCheckOutReady } from '../hooks/useCheckOutReady';
import { useAttendanceCall } from '../hooks/useAttendanceCall';

const BUTTON =
  'min-h-[44px] w-full rounded-lg border px-3 py-2 text-left text-xs font-bold leading-snug disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-sky-300 xl:min-h-[36px] xl:w-auto xl:text-right';
const CHECK_IN = 'border-transparent bg-brand text-white hover:bg-brand-dark';
const CHECK_OUT = 'border-green-200 bg-ok-soft text-ok-ink hover:bg-green-100';

const actionFor = ({ person, canCheckOut, run }) => {
  const name = fullName(person);
  if (!isPresent(person)) {
    const previous = person.visitId ?? null;
    return {
      label: `Check-in ${name}`,
      tone: CHECK_IN,
      onClick: () => run('attendance.checkIn', [person._id, previous]),
    };
  }
  if (!canCheckOut) return null;
  return {
    label: `Check-out ${name}`,
    tone: CHECK_OUT,
    onClick: () => run('attendance.checkOut', [person._id, person.visitId]),
  };
};

const Waiting = ({ clock }) =>
  clock.failed ? (
    <button
      type="button"
      onClick={() => clock.resync()}
      className="text-xs font-bold text-brand underline"
    >
      Server time unavailable: retry
    </button>
  ) : (
    <span className="text-xs text-muted">
      {clock.sample
        ? 'Check-out opens 5 s after check-in'
        : 'Waiting for server time…'}
    </span>
  );

export const AttendanceAction = ({ person, clock }) => {
  const canCheckOut = useCheckOutReady(person, clock.sample);
  const { pending, message, run } = useAttendanceCall(clock);
  const action = actionFor({ person, canCheckOut, run });
  return (
    <div className="flex flex-col items-stretch gap-1 xl:items-end">
      {action ? (
        <button
          type="button"
          disabled={pending || !clock.connected}
          onClick={action.onClick}
          className={`${BUTTON} ${action.tone}`}
        >
          {action.label}
        </button>
      ) : (
        <Waiting clock={clock} />
      )}
      <span role="status" className="text-xs text-warn">
        {message}
      </span>
    </div>
  );
};
