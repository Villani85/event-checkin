// State of the "Pass code" panel: the typed code, the scanner, and the one status line.
// Typing and scanning share one submission path (usePassFlow). When the scanner closes,
// focus goes back to the code field, or to the status line if the field is disabled.
import { useEffect, useRef, useState } from 'react';
import { PASS_MESSAGES } from '../../imports/lib/pass-flow';
import { usePassFlow } from './usePassFlow';

const pausedReason = ({ ready, connected }) => {
  if (!ready) return 'Loading attendees…';
  return connected ? '' : 'Offline: pass check-in is paused.';
};

// The scanner part of the panel. `open` is a live flag, not React state: a detection
// delivered after any way out (Stop, Esc, offline, not ready) submits nothing (review
// 310d51c, B11). Focus moves back once the scanner has left the page: while its modal
// dialog is still open, everything behind it is inert and cannot take focus.
const usePassScanner = ({ paused, input, status, onNotice }) => {
  const [scanning, setScanning] = useState(false);
  const open = useRef(false);
  const refocus = useRef(false);
  useEffect(() => {
    if (scanning || !refocus.current) return;
    refocus.current = false;
    (input.current?.disabled ? status.current : input.current)?.focus();
  }, [scanning, input, status]);
  const close = (scanError) => {
    open.current = false;
    refocus.current = true;
    setScanning(false);
    if (scanError) onNotice(scanError);
  };
  useEffect(() => {
    if (paused && scanning) close(null);
  });
  const start = () => {
    open.current = true;
    setScanning(true);
  };
  return { scanning, open, start, close };
};

// Colour of the status line (as in the design mockup of the results): success green,
// "already in" blue, every other result amber; pending and paused stay plain.
const TONES = {
  'checked-in': 'ok',
  'already-in': 'info',
  ...Object.fromEntries(
    ['unknown', 'stale', 'invalid', 'rate-limited', 'lost-before', 'lost-after']
      .concat(['outcome-unknown', 'failed'])
      .map((status) => [status, 'warn'])
  ),
};

// The status line: the last result, and while paused also why the form is disabled
// (review 310d51c, N19), so an old result never hides the current state.
const statusLine = ({ notice, state, paused }) => {
  const result = notice || PASS_MESSAGES[state.status]?.(state.name) || '';
  const tone = notice ? 'warn' : TONES[state.status] || 'neutral';
  if (!paused) return { message: result, tone };
  return {
    message: [result, paused].filter(Boolean).join(' '),
    tone: 'neutral',
  };
};

export const usePassCheckIn = ({ eventId, ready, connected, scanErrors }) => {
  const { state, submit } = usePassFlow({ eventId, ready });
  const [code, setCode] = useState('');
  const [notice, setNotice] = useState('');
  const input = useRef(null);
  const status = useRef(null);
  const paused = pausedReason({ ready, connected });
  const scanner = usePassScanner({
    ...{ paused, input, status },
    onNotice: (scanError) => setNotice(scanErrors[scanError]),
  });
  useEffect(() => {
    if (state.status === 'checked-in') setCode('');
  }, [state]);
  const send = (raw) => {
    if (submit(raw)) setNotice('');
  };
  const scanned = (value) => {
    if (!scanner.open.current) return;
    setCode(value);
    scanner.close(null);
    send(value);
  };
  return {
    ...{ code, setCode, input, status, paused, send, scanned },
    scanning: scanner.scanning,
    openScanner: scanner.start,
    closeScanner: scanner.close,
    busy: state.status === 'pending',
    ...statusLine({ notice, state, paused }),
  };
};
