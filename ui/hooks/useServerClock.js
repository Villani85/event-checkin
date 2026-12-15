// Server clock for the check-out button: one time.now() sample per request, plus the
// monotonic performance.now() since it arrived. The lifecycle rules are the pure
// clockReducer (imports/lib/server-clock.js, tested with interleaved answers):
// - a request or a disconnect opens a new generation and hides the old sample at once;
// - only the current generation's answer counts, success or failure;
// - a failed current request sets `failed`; the UI offers an explicit retry (no polling).
import { Meteor } from 'meteor/meteor';
import { useCallback, useEffect, useReducer, useRef } from 'react';
import { useTracker } from 'meteor/react-meteor-data';
import { CLOCK_START, clockReducer } from '../../imports/lib/server-clock';

export const useServerClock = () => {
  const connected = useTracker(() => Meteor.status().connected, []);
  const [state, dispatch] = useReducer(clockReducer, CLOCK_START);
  const generation = useRef(0);
  const next = () => {
    generation.current += 1;
    return generation.current;
  };

  const resync = useCallback(async () => {
    const current = next();
    dispatch({ type: 'request', generation: current });
    try {
      const serverNow = await Meteor.callAsync('time.now');
      const sample = {
        serverMs: serverNow.getTime(),
        receivedAt: performance.now(),
        requestId: current,
      };
      dispatch({ type: 'success', generation: current, sample });
    } catch {
      dispatch({ type: 'failure', generation: current });
    }
  }, []);

  useEffect(() => {
    if (connected) resync();
    else dispatch({ type: 'disconnect', generation: next() });
  }, [connected, resync]);

  return {
    connected,
    sample: connected ? state.sample : null,
    failed: connected && state.failed,
    resync,
  };
};
