// One pass submission = resolve, then redeem with that resolve's expectation. The flow must
// never send a redeem for an invalidated submission (disconnect, readiness loss, event
// change, unmount), never let a stale continuation touch a newer one, and report outcomes
// truthfully. Calls are counted with their arguments. See docs/PASS.md, Client.
const assert = require('node:assert/strict');
const {
  createPassFlow,
  statusOfError,
  PASS_MESSAGES,
} = require('../../imports/lib/pass-flow');

const deferred = () => {
  let resolve;
  let reject;
  const promise = new Promise((ok, ko) => {
    resolve = ok;
    reject = ko;
  });
  return { promise, resolve, reject };
};
const tick = () =>
  new Promise((done) => {
    setImmediate(done);
  });

const setup = (context = { eventId: 'A', ready: true, connected: true }) => {
  const calls = [];
  const pending = [];
  const states = [];
  const ctx = { ...context };
  const flow = createPassFlow({
    call: (...args) => {
      calls.push(args);
      const d = deferred();
      pending.push(d);
      return d.promise;
    },
    getContext: () => ctx,
    onChange: (state) => states.push(state),
  });
  const last = () => states[states.length - 1];
  return { flow, calls, pending, states, ctx, last };
};
const READY = {
  status: 'ready',
  name: 'Ada Lovelace',
  expectedPreviousVisitId: 'v1',
};
const redeems = (calls) => calls.filter(([name]) => name === 'pass.redeem');

describe('pass flow: one submission', () => {
  it('resolves, then redeems with that expectation and the same raw code', async () => {
    const t = setup();
    t.flow.submit('7k3m q9td');
    assert.deepEqual(t.calls[0], ['pass.resolve', 'A', '7k3m q9td']);
    t.pending[0].resolve(READY);
    await tick();
    assert.deepEqual(t.calls[1], ['pass.redeem', 'A', '7k3m q9td', 'v1']);
    t.pending[1].resolve({ status: 'checked-in', name: 'Ada Lovelace' });
    await tick();
    assert.deepEqual(t.last(), { status: 'checked-in', name: 'Ada Lovelace' });
  });

  it('does not redeem after unknown or already-in', async () => {
    const t = setup();
    t.flow.submit('x');
    t.pending[0].resolve({ status: 'already-in', name: 'Ada Lovelace' });
    await tick();
    assert.equal(redeems(t.calls).length, 0);
    assert.equal(t.last().status, 'already-in');
    t.flow.submit('y');
    t.pending[1].resolve({ status: 'unknown' });
    await tick();
    assert.equal(redeems(t.calls).length, 0);
    assert.equal(t.last().status, 'unknown');
  });

  it('single flight: a second submit in the same tick is ignored', () => {
    const t = setup();
    assert.equal(t.flow.submit('a'), true);
    assert.equal(t.flow.submit('b'), false);
    assert.equal(t.calls.length, 1);
  });

  it('refuses to start without a ready, connected event', () => {
    [{ ready: false }, { connected: false }, { eventId: '' }].forEach(
      (change) => {
        const t = setup({
          eventId: 'A',
          ready: true,
          connected: true,
          ...change,
        });
        assert.equal(t.flow.submit('a'), false);
        assert.equal(t.calls.length, 0);
      }
    );
  });
});

describe('pass flow: invalidation before redeem', () => {
  it('a disconnect while resolving: late ready never redeems, nothing saved', async () => {
    const t = setup();
    t.flow.submit('a');
    t.ctx.connected = false;
    t.flow.contextChanged();
    assert.equal(t.last().status, 'lost-before');
    t.ctx.connected = true;
    t.flow.contextChanged();
    t.pending[0].resolve(READY);
    await tick();
    assert.equal(redeems(t.calls).length, 0);
    assert.equal(t.last().status, 'lost-before');
  });

  it('ready → not ready → ready while resolving still invalidates', async () => {
    const t = setup();
    t.flow.submit('a');
    t.ctx.ready = false;
    t.flow.contextChanged();
    t.ctx.ready = true;
    t.flow.contextChanged();
    t.pending[0].resolve(READY);
    await tick();
    assert.equal(redeems(t.calls).length, 0);
  });

  it('a stale continuation does not release or reset a newer submission', async () => {
    const t = setup();
    t.flow.submit('old');
    t.ctx.connected = false;
    t.flow.contextChanged();
    t.ctx.connected = true;
    t.flow.contextChanged();
    assert.equal(t.flow.submit('new'), true);
    t.pending[0].resolve(READY);
    await tick();
    assert.equal(
      t.flow.submit('third'),
      false,
      'the new submission still holds the lock'
    );
    assert.equal(t.last().status, 'pending');
    t.pending[1].resolve(READY);
    await tick();
    assert.deepEqual(redeems(t.calls), [['pass.redeem', 'A', 'new', 'v1']]);
  });

  it('checks the context again at dispatch time', async () => {
    const t = setup();
    t.flow.submit('a');
    t.ctx.connected = false; // lost before any notification reached the flow
    t.pending[0].resolve(READY);
    await tick();
    assert.equal(redeems(t.calls).length, 0);
    assert.equal(t.last().status, 'lost-before');
  });

  it('dispose (event change, unmount) drops every later answer', async () => {
    const t = setup();
    t.flow.submit('a');
    t.flow.dispose();
    const before = t.states.length;
    t.pending[0].resolve(READY);
    await tick();
    assert.equal(redeems(t.calls).length, 0);
    assert.equal(t.states.length, before);
    assert.equal(t.flow.submit('b'), false);
  });

  it('a resolve error before any write is a known failure', async () => {
    const t = setup();
    t.flow.submit('a');
    t.pending[0].reject({ error: 'pass-failed' });
    await tick();
    assert.equal(t.last().status, 'failed');
    assert.equal(t.flow.submit('b'), true, 'the lock was released');
  });
});

describe('pass flow: after redeem was sent', () => {
  const toRedeem = async () => {
    const t = setup();
    t.flow.submit('a');
    t.pending[0].resolve(READY);
    await tick();
    return t;
  };

  it('a disconnect makes any later non-success answer uncertain', async () => {
    const t = await toRedeem();
    t.ctx.connected = false;
    t.flow.contextChanged();
    t.ctx.connected = true;
    t.flow.contextChanged();
    t.pending[1].resolve({ status: 'stale' });
    await tick();
    assert.equal(t.last().status, 'lost-after');
  });

  it('a success after a disconnect is still a success', async () => {
    const t = await toRedeem();
    t.ctx.connected = false;
    t.flow.contextChanged();
    t.pending[1].resolve({ status: 'checked-in', name: 'Ada Lovelace' });
    await tick();
    assert.equal(t.last().status, 'checked-in');
  });

  it('an error after the write was sent is never a definite failure', async () => {
    const t = await toRedeem();
    t.pending[1].reject(new Error('socket closed'));
    await tick();
    assert.equal(t.last().status, 'outcome-unknown');
  });
});

describe('pass flow: errors and messages', () => {
  it('maps wire errors by code, not by text', () => {
    assert.equal(statusOfError({ error: 400 }, 'resolving'), 'invalid');
    assert.equal(statusOfError({ error: 400 }, 'redeeming'), 'invalid');
    assert.equal(
      statusOfError({ error: 'too-many-requests' }, 'resolving'),
      'rate-limited'
    );
    assert.equal(
      statusOfError({ error: 'too-many-requests' }, 'redeeming'),
      'rate-limited'
    );
    assert.equal(
      statusOfError({ error: 'pass-unavailable' }, 'resolving'),
      'failed'
    );
    assert.equal(
      statusOfError({ error: 'pass-failed' }, 'redeeming'),
      'failed'
    );
    assert.equal(
      statusOfError({ error: 'pass-outcome-unknown' }, 'redeeming'),
      'outcome-unknown'
    );
    assert.equal(statusOfError(new Error('x'), 'resolving'), 'failed');
    assert.equal(statusOfError(new Error('x'), 'redeeming'), 'outcome-unknown');
  });

  it('has one message per status, with the name where it helps', () => {
    assert.equal(PASS_MESSAGES['checked-in']('Ada'), 'Checked in Ada.');
    assert.equal(
      PASS_MESSAGES['already-in']('Ada'),
      'Ada is already checked in.'
    );
    [
      'unknown',
      'stale',
      'invalid',
      'rate-limited',
      'lost-before',
      'lost-after',
      'outcome-unknown',
      'failed',
      'pending',
    ].forEach((status) =>
      assert.equal(typeof PASS_MESSAGES[status](), 'string', status)
    );
  });
});
