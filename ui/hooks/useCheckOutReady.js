// True once the current visit may be checked out on the current server sample. One timeout
// per (visit, sample) key (armReadiness, tested with fake timers); a new sample or a
// re-entry changes the key, so a button shown under the old key is hidden in the same
// render and reappears only after the real remaining time.
import { useEffect, useState } from 'react';
import {
  armReadiness,
  checkOutWait,
  readinessKey,
} from '../../imports/lib/server-clock';

const TIMERS = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (timer) => clearTimeout(timer),
};

export const useCheckOutReady = (person, sample) => {
  const key = readinessKey(person, sample);
  const [readyKey, setReadyKey] = useState(null);

  // A re-render with a new person object re-arms the timer with the wait recomputed from
  // now, so it still fires at the same moment.
  useEffect(
    () =>
      armReadiness(
        key,
        key ? checkOutWait(person, sample, performance.now()) : 0,
        TIMERS,
        setReadyKey
      ),
    [key, person, sample]
  );

  return key !== null && readyKey === key;
};
