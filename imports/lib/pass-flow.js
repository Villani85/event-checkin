// Client side of a pass check-in, without React: one submission = pass.resolve, then
// pass.redeem with the expectation of that resolve (never resolved again). The guards are
// synchronous, so they hold before any render:
// - one submission at a time, owned by its generation; a stale continuation can neither
//   release nor reset a newer one;
// - losing the connection or readiness while resolving invalidates the submission at once
//   (even if they come back before the answer); the context is checked again right before
//   redeem is sent;
// - once redeem is sent it cannot be undone: a later disconnect makes every answer except
//   a success "result unknown", and an error after sending is never a definite failure.
// See docs/PASS.md, Client.

const PASS_MESSAGES = {
  pending: () => 'Checking the pass…',
  'checked-in': (name) => `Checked in ${name}.`,
  'already-in': (name) => `${name} is already checked in.`,
  unknown: () => 'No pass with this code for this event.',
  stale: () => 'No change. Check the list.',
  invalid: () => 'Invalid code: 8 letters or digits, like 7K3M-Q9TD.',
  'rate-limited': () => 'Too many attempts. Wait a few seconds.',
  'lost-before': () =>
    'Connection lost: nothing was saved. Submit the pass again.',
  'lost-after': () => 'Connection lost: the result is unknown. Check the list.',
  'outcome-unknown': () => 'The result is unknown. Check the list.',
  failed: () => 'Could not check in. Try again.',
};

const KNOWN_ERRORS = {
  400: 'invalid',
  'too-many-requests': 'rate-limited',
  'pass-unavailable': 'failed',
  'pass-failed': 'failed',
  'pass-outcome-unknown': 'outcome-unknown',
};

// Errors are read by their code. Anything else is a known failure only before redeem.
const statusOfError = (error, phase) =>
  KNOWN_ERRORS[error?.error] ||
  (phase === 'redeeming' ? 'outcome-unknown' : 'failed');

const eligible = ({ eventId, ready, connected }) =>
  Boolean(eventId) && ready && connected;

class PassFlow {
  constructor({ call, getContext, onChange }) {
    Object.assign(this, { call, getContext, onChange });
    this.generation = 0;
    this.owner = null; // generation that holds the single-flight lock
    this.phase = 'idle';
    this.uncertain = false;
    this.disposed = false;
  }

  show(status, name) {
    if (!this.disposed) this.onChange(name ? { status, name } : { status });
  }

  release(mine) {
    if (this.owner !== mine) return;
    this.owner = null;
    this.phase = 'idle';
  }

  invalidate() {
    this.generation += 1;
    this.owner = null;
    this.phase = 'idle';
  }

  finish(mine, answer) {
    if (this.owner !== mine) return;
    const lost = this.uncertain && answer.status !== 'checked-in';
    this.show(lost ? 'lost-after' : answer.status, answer.name);
    this.release(mine);
  }

  fail(mine, error) {
    if (this.owner !== mine) return;
    const status = statusOfError(error, this.phase);
    this.show(this.uncertain && status !== 'invalid' ? 'lost-after' : status);
    this.release(mine);
  }

  async redeem(mine, context, raw, resolved) {
    const now = this.getContext();
    if (!eligible(now) || now.eventId !== context.eventId) {
      this.show('lost-before');
      this.invalidate();
      return;
    }
    this.phase = 'redeeming';
    const args = [context.eventId, raw, resolved.expectedPreviousVisitId];
    this.finish(mine, await this.call('pass.redeem', ...args));
  }

  async run(mine, context, raw) {
    try {
      const resolved = await this.call('pass.resolve', context.eventId, raw);
      if (this.owner !== mine) return;
      if (resolved.status !== 'ready') this.finish(mine, resolved);
      else await this.redeem(mine, context, raw, resolved);
    } catch (error) {
      this.fail(mine, error);
    }
  }

  // Starts a submission; false when one is running or the event is not usable.
  submit(raw) {
    const context = this.getContext();
    if (this.disposed || this.owner !== null || !eligible(context))
      return false;
    this.generation += 1;
    const mine = this.generation;
    Object.assign(this, { owner: mine, phase: 'resolving', uncertain: false });
    this.show('pending');
    this.run(mine, context, raw);
    return true;
  }

  // Called on every connection or readiness change.
  contextChanged() {
    if (this.owner === null || eligible(this.getContext())) return;
    if (this.phase === 'resolving') {
      this.show('lost-before');
      this.invalidate();
    } else if (this.phase === 'redeeming') {
      this.uncertain = true;
    }
  }

  dispose() {
    this.invalidate();
    this.disposed = true;
  }
}

const createPassFlow = (options) => new PassFlow(options);

module.exports = { createPassFlow, statusOfError, PASS_MESSAGES };
