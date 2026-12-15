// Client clock rules (review c669b45 B1), with fake time: the check-out button belongs to
// the current visit AND the current valid server sample. Review 91ea18d B1: only the answer
// to the current request generation counts, success or failure, and a disconnect or a new
// request makes the old sample unusable at once.
const assert = require('node:assert/strict');
const {
  estimateServerNow,
  checkOutWait,
  readinessKey,
  CLOCK_START,
  clockReducer,
  armReadiness,
} = require('../../imports/lib/server-clock');

const CHECK_IN = Date.UTC(2026, 11, 15, 10, 0, 0);
const present = { visitId: 'v1', checkInAt: new Date(CHECK_IN) };
// A server sample: the server said `serverMs` when performance.now() was `receivedAt`.
const sample = (serverMs, receivedAt = 1000, requestId = 1) => ({
  serverMs,
  receivedAt,
  requestId,
});

describe('server clock estimate', () => {
  it('advances the sample by the monotonic time elapsed since it arrived', () => {
    const now = estimateServerNow(sample(CHECK_IN, 1000), 3500);
    assert.equal(now.getTime(), CHECK_IN + 2500);
  });

  it('is unknown without a sample', () => {
    assert.equal(estimateServerNow(null, 3500), null);
  });
});

describe('check-out wait', () => {
  it('an already eligible visit is ready at once', () => {
    assert.equal(checkOutWait(present, sample(CHECK_IN + 60_000), 1000), 0);
  });

  it('a corrected sample with 2 s left waits exactly 2 s', () => {
    assert.equal(checkOutWait(present, sample(CHECK_IN + 3000), 1000), 2000);
  });

  it('a sample behind the check-in waits for check-in + 5 s on that estimate', () => {
    assert.equal(checkOutWait(present, sample(CHECK_IN - 1000), 1000), 6000);
  });

  it('is unknown without a sample or when the person is not present', () => {
    assert.equal(checkOutWait(present, null, 1000), null);
    assert.equal(checkOutWait({}, sample(CHECK_IN), 1000), null);
    assert.equal(
      checkOutWait(
        { ...present, checkOutAt: new Date(CHECK_IN + 9000) },
        sample(CHECK_IN + 9000),
        1000
      ),
      null
    );
  });
});

describe('readiness key', () => {
  it('belongs to the visit and to the sample', () => {
    assert.equal(readinessKey(present, sample(CHECK_IN, 1, 7)), 'v1:7');
  });

  it('changes with a new sample or a re-entry, so readiness is recomputed', () => {
    const before = readinessKey(present, sample(CHECK_IN, 1, 7));
    assert.notEqual(readinessKey(present, sample(CHECK_IN, 1, 8)), before);
    assert.notEqual(
      readinessKey({ ...present, visitId: 'v2' }, sample(CHECK_IN, 1, 7)),
      before
    );
  });

  it('is null (no button) without a sample or when not present', () => {
    assert.equal(readinessKey(present, null), null);
    assert.equal(readinessKey({}, sample(CHECK_IN)), null);
  });
});

// Replays actions through the clock reducer, like the hook does.
const play = (...actions) => actions.reduce(clockReducer, CLOCK_START);
const request = (generation) => ({ type: 'request', generation });
const disconnect = (generation) => ({ type: 'disconnect', generation });
const success = (generation, value) => ({
  type: 'success',
  generation,
  sample: value,
});
const failure = (generation) => ({ type: 'failure', generation });

describe('clock request lifecycle', () => {
  it('starts with no sample and no failure', () => {
    assert.deepEqual(CLOCK_START, {
      generation: 0,
      sample: null,
      failed: false,
    });
  });

  it('uses the answer to the current request', () => {
    const s1 = sample(CHECK_IN, 1000, 1);
    assert.deepEqual(play(request(1), success(1, s1)), {
      generation: 1,
      sample: s1,
      failed: false,
    });
  });

  it('ignores an old success that arrives after disconnect and reconnect', () => {
    const old = sample(CHECK_IN, 1000, 1);
    const state = play(request(1), disconnect(2), request(3), success(1, old));
    assert.equal(state.sample, null);
    assert.equal(state.failed, false);
    const fresh = sample(CHECK_IN + 9000, 5000, 3);
    assert.equal(
      play(
        request(1),
        disconnect(2),
        request(3),
        success(1, old),
        success(3, fresh)
      ).sample,
      fresh
    );
  });

  it('ignores an old error that arrives after a newer success', () => {
    const fresh = sample(CHECK_IN, 1000, 2);
    const state = play(request(1), request(2), success(2, fresh), failure(1));
    assert.equal(state.sample, fresh);
    assert.equal(state.failed, false);
  });

  it('hides a ready check-out as soon as a corrective request starts, and offers retry if it fails', () => {
    const eligible = sample(CHECK_IN + 60_000, 1000, 1);
    const ready = play(request(1), success(1, eligible));
    assert.equal(checkOutWait(present, ready.sample, 1000), 0);
    const resampling = clockReducer(ready, request(2));
    assert.equal(readinessKey(present, resampling.sample), null);
    const failed = clockReducer(resampling, failure(2));
    assert.equal(failed.failed, true);
    assert.equal(readinessKey(present, failed.sample), null);
  });

  it('a corrected sample moves eligibility back: 2 s left, a new key', () => {
    const eligible = sample(CHECK_IN + 60_000, 1000, 1);
    const corrected = sample(CHECK_IN + 3000, 7000, 2);
    const state = play(
      request(1),
      success(1, eligible),
      request(2),
      success(2, corrected)
    );
    assert.equal(checkOutWait(present, state.sample, 7000), 2000);
    assert.notEqual(
      readinessKey(present, state.sample),
      readinessKey(present, eligible)
    );
  });

  it('recovers on retry after a failure', () => {
    const fresh = sample(CHECK_IN, 9000, 3);
    const state = play(request(1), failure(1), request(3), success(3, fresh));
    assert.deepEqual(state, { generation: 3, sample: fresh, failed: false });
  });

  it('drops the sample and any failure on disconnect', () => {
    const s1 = sample(CHECK_IN, 1000, 1);
    assert.deepEqual(play(request(1), success(1, s1), disconnect(2)), {
      generation: 2,
      sample: null,
      failed: false,
    });
    assert.equal(play(request(1), failure(1), disconnect(2)).failed, false);
  });

  it('leaves the state unchanged for an unknown action', () => {
    const state = play(request(1));
    assert.equal(clockReducer(state, { type: 'other' }), state);
  });
});

// Fake timers: each set() is recorded, fire(id) runs it unless cleared.
const fakeTimers = () => {
  const timers = new Map();
  let id = 0;
  return {
    set: (fn, ms) => {
      id += 1;
      timers.set(id, { fn, ms });
      return id;
    },
    clear: (timer) => timers.delete(timer),
    pending: () => [...timers.values()],
    fireAll: () => [...timers.values()].forEach((t) => t.fn()),
  };
};

describe('readiness timer', () => {
  it('fires once after the remaining wait with the key it was armed for', () => {
    const timers = fakeTimers();
    const fired = [];
    armReadiness('v1:1', 2000, timers, (key) => fired.push(key));
    assert.deepEqual(
      timers.pending().map((t) => t.ms),
      [2000]
    );
    timers.fireAll();
    assert.deepEqual(fired, ['v1:1']);
  });

  it('is cancelled by a new visit, a new sample or an unmount', () => {
    const timers = fakeTimers();
    const fired = [];
    const cancel = armReadiness('v1:1', 2000, timers, (key) => fired.push(key));
    cancel();
    timers.fireAll();
    assert.deepEqual(fired, []);
    assert.equal(timers.pending().length, 0);
  });

  it('arms nothing without a key (no sample, or not present)', () => {
    const timers = fakeTimers();
    const cancel = armReadiness(null, 0, timers, () => assert.fail('fired'));
    cancel();
    assert.equal(timers.pending().length, 0);
  });
});
