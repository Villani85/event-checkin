// One camera scanning session, without React (the browser APIs are passed in, so the
// lifecycle is unit-tested). Every way out ends in the same cleanup: stop scheduling, stop
// every acquired track, clear srcObject. A stream that arrives after close is stopped at
// once; a detection, rejection or error from a closed session is ignored, so it can never
// touch a newer session or submit anything. See docs/PASS.md, Scanner.
const SCAN_EVERY_MS = 250;
const stopTracks = (stream) =>
  stream?.getTracks().forEach((track) => track.stop());

class QrScanSession {
  constructor({ getUserMedia, createDetector, getVideo, timers, handlers }) {
    Object.assign(this, { getUserMedia, createDetector, getVideo, timers });
    this.handlers = handlers; // { onScanning, onCode, onError }
    this.closed = false;
    this.stream = null;
    this.timer = null;
  }

  close() {
    this.closed = true;
    this.timers.clear(this.timer);
    stopTracks(this.stream);
    const video = this.getVideo();
    if (video) video.srcObject = null;
  }

  fail(kind) {
    if (this.closed) return;
    this.close();
    this.handlers.onError(kind);
  }

  async scan(detector) {
    if (this.closed) return;
    try {
      const found = await detector.detect(this.getVideo());
      if (this.closed) return;
      const value = found.find((code) => code.rawValue)?.rawValue;
      if (!value) {
        this.timer = this.timers.set(() => this.scan(detector), SCAN_EVERY_MS);
        return;
      }
      this.close();
      this.handlers.onCode(value);
    } catch {
      this.fail('read');
    }
  }

  async start() {
    try {
      const stream = await this.getUserMedia({
        video: { facingMode: 'environment' },
      });
      if (this.closed) {
        stopTracks(stream);
        return;
      }
      this.stream = stream;
      const video = this.getVideo();
      video.srcObject = stream;
      await video.play();
      if (this.closed) return;
      this.handlers.onScanning();
      await this.scan(this.createDetector());
    } catch (error) {
      this.fail(error?.name === 'NotAllowedError' ? 'denied' : 'unavailable');
    }
  }
}

// Starts a session and returns its close function.
const startQrScan = (options) => {
  const session = new QrScanSession(options);
  session.start();
  return () => session.close();
};

module.exports = { startQrScan, SCAN_EVERY_MS };
