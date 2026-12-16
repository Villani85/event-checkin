// Camera scanning while the scanner dialog is open: one session per mount, closed on
// unmount and by `stop`. `stop` is synchronous: the dialog calls it before closing, so a
// detection that completes before React unmounts the dialog is already ignored (review
// 310d51c, B11). The lifecycle rules are in imports/lib/qr-scan-session.js.
import { useEffect, useRef, useState } from 'react';
import { startQrScan } from '../../imports/lib/qr-scan-session';

export const useQrScanner = ({ onCode, onError }) => {
  const video = useRef(null);
  const [phase, setPhase] = useState('starting');
  const handlers = useRef({ onCode, onError });
  handlers.current = { onCode, onError };
  const stopRef = useRef(() => {});
  useEffect(() => {
    stopRef.current = startQrScan({
      getUserMedia: (constraints) =>
        navigator.mediaDevices.getUserMedia(constraints),
      createDetector: () =>
        new window.BarcodeDetector({ formats: ['qr_code'] }),
      getVideo: () => video.current,
      // Wrapped: window timers throw "Illegal invocation" when called as methods of
      // another object (found by the scanner browser test).
      timers: {
        set: (fn, ms) => setTimeout(fn, ms),
        clear: (id) => clearTimeout(id),
      },
      handlers: {
        onScanning: () => setPhase('scanning'),
        onCode: (value) => handlers.current.onCode(value),
        onError: (kind) => handlers.current.onError(kind),
      },
    });
    return () => stopRef.current();
  }, []);
  return { video, phase, stop: () => stopRef.current() };
};
