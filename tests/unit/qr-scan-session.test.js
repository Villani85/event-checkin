// Camera scanning lifecycle with fake media, video and detector: every way out stops every
// track and clears srcObject; late results of a closed session are ignored and never touch
// a newer session. See docs/PASS.md, Scanner (B10).
const assert = require('node:assert/strict');
const { startQrScan } = require('../../imports/lib/qr-scan-session');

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

const fakeStream = () => {
  const stopped = [false, false];
  const tracks = stopped.map((_, i) => ({
    stop: () => {
      stopped[i] = true;
    },
  }));
  return {
    getTracks: () => tracks,
    allStopped: () => stopped.every(Boolean),
  };
};

const setup = ({ media, play = async () => {}, detects = [] } = {}) => {
  const events = [];
  const video = { srcObject: 'none', play };
  const timers = {
    scheduled: [],
    set: (fn) => timers.scheduled.push(fn),
    clear: () => {},
  };
  const detectCalls = [];
  const detector = {
    detect: () => {
      const next = detects[detectCalls.length];
      detectCalls.push(1);
      return typeof next === 'function' ? next() : next;
    },
  };
  const close = startQrScan({
    getUserMedia: () => media,
    createDetector: () => detector,
    getVideo: () => video,
    timers,
    handlers: {
      onScanning: () => events.push('scanning'),
      onCode: (value) => events.push(`code:${value}`),
      onError: (kind) => events.push(`error:${kind}`),
    },
  });
  return { close, events, video, timers, detectCalls };
};

describe('QR scan session', () => {
  it('a decoded value closes the session and reports it once', async () => {
    const stream = fakeStream();
    const t = setup({
      media: Promise.resolve(stream),
      detects: [Promise.resolve([{ rawValue: '7K3M-Q9TD' }])],
    });
    await tick();
    assert.deepEqual(t.events, ['scanning', 'code:7K3M-Q9TD']);
    assert.ok(stream.allStopped());
    assert.equal(t.video.srcObject, null);
  });

  it('keeps scanning while nothing is found', async () => {
    const t = setup({
      media: Promise.resolve(fakeStream()),
      detects: [Promise.resolve([])],
    });
    await tick();
    assert.equal(t.timers.scheduled.length, 1);
    assert.deepEqual(t.events, ['scanning']);
  });

  it('permission denied and unavailable camera are terminal and distinct', async () => {
    const denied = setup({
      media: Promise.reject(
        Object.assign(new Error('x'), { name: 'NotAllowedError' })
      ),
    });
    const missing = setup({
      media: Promise.reject(
        Object.assign(new Error('x'), { name: 'NotFoundError' })
      ),
    });
    await tick();
    assert.deepEqual(denied.events, ['error:denied']);
    assert.deepEqual(missing.events, ['error:unavailable']);
  });

  it('a video that cannot start stops every track', async () => {
    const stream = fakeStream();
    const t = setup({
      media: Promise.resolve(stream),
      play: () => Promise.reject(new Error('play')),
    });
    await tick();
    assert.deepEqual(t.events, ['error:unavailable']);
    assert.ok(stream.allStopped());
    assert.equal(t.video.srcObject, null);
  });

  [
    ['rejects', () => Promise.reject(new Error('detect'))],
    [
      'throws',
      () => {
        throw new Error('sync');
      },
    ],
  ].forEach(([how, detect]) => {
    it(`a detector that ${how} stops the camera, with no more scans`, async () => {
      const stream = fakeStream();
      const t = setup({ media: Promise.resolve(stream), detects: [detect] });
      await tick();
      assert.deepEqual(t.events, ['scanning', 'error:read']);
      assert.ok(stream.allStopped());
      assert.equal(t.timers.scheduled.length, 0);
    });
  });

  it('a stream that arrives after close is stopped at once, without scanning', async () => {
    const media = deferred();
    const stream = fakeStream();
    const t = setup({ media: media.promise });
    t.close();
    media.resolve(stream);
    await tick();
    assert.ok(stream.allStopped());
    assert.deepEqual(t.events, []);
  });

  it('a late detection or rejection of a closed session is ignored', async () => {
    const late = deferred();
    const t = setup({
      media: Promise.resolve(fakeStream()),
      detects: [late.promise],
    });
    await tick();
    t.close();
    late.resolve([{ rawValue: '7K3M-Q9TD' }]);
    await tick();
    assert.deepEqual(t.events, ['scanning']);
    const lateError = deferred();
    const old = setup({
      media: Promise.resolve(fakeStream()),
      detects: [lateError.promise],
    });
    await tick();
    old.close();
    const newer = fakeStream();
    const next = setup({
      media: Promise.resolve(newer),
      detects: [deferred().promise],
    });
    await tick();
    lateError.reject(new Error('late'));
    await tick();
    assert.deepEqual(old.events, ['scanning']);
    assert.equal(
      newer.allStopped(),
      false,
      'the newer session keeps its camera'
    );
    next.close();
    assert.ok(newer.allStopped());
  });
});
