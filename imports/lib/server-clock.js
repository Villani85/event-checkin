// Client-side clock rules for the check-out button (pure, so they are tested with fake
// time). A sample is { serverMs, receivedAt, requestId }: what time.now() returned, the
// performance.now() when it arrived, and which request generation it answered.
const {
  checkOutDelayMs,
  isPresent,
} = require('../api/attendance/attendance.service');

const estimateServerNow = (sample, perfNow) =>
  sample ? new Date(sample.serverMs + (perfNow - sample.receivedAt)) : null;

// Milliseconds until the button may show; null = unknown (no sample) or not present.
const checkOutWait = (person, sample, perfNow) => {
  if (!sample || !isPresent(person)) return null;
  return checkOutDelayMs(person.checkInAt, estimateServerNow(sample, perfNow));
};

// Readiness belongs to the visit AND the sample: a re-entry or a new sample (resync,
// reconnect) gives a new key, so a button shown under an old key disappears at once.
const readinessKey = (person, sample) =>
  sample && isPresent(person) ? `${person.visitId}:${sample.requestId}` : null;

// Clock request lifecycle (review 91ea18d B1). Every request and every disconnect opens a
// new generation and drops the usable sample at once; only the answer to the current
// generation counts, success or failure, so an old answer never comes back after a
// reconnect and an old error never hides a newer sample. `failed` = the current request
// failed: the UI offers an explicit retry (no polling).
const CLOCK_START = { generation: 0, sample: null, failed: false };

const clockReducer = (state, action) => {
  const current = action.generation === state.generation;
  switch (action.type) {
    case 'request':
    case 'disconnect':
      return { generation: action.generation, sample: null, failed: false };
    case 'success':
      return current
        ? { ...state, sample: action.sample, failed: false }
        : state;
    case 'failure':
      return current ? { ...state, failed: true } : state;
    default:
      return state;
  }
};

// One timeout per readiness key: fires onReady(key) after `wait` ms; the returned cancel
// runs when the key changes (new visit, new sample) or the row unmounts.
const armReadiness = (key, wait, timers, onReady) => {
  if (!key) return () => {};
  const timer = timers.set(() => onReady(key), wait);
  return () => timers.clear(timer);
};

module.exports = {
  estimateServerNow,
  checkOutWait,
  readinessKey,
  CLOCK_START,
  clockReducer,
  armReadiness,
};
