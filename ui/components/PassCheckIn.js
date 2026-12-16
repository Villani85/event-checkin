// "Pass code" form above the attendee filters: type the code, or scan its QR where the
// browser can. Disabled, with the reason, while the event is loading or offline. State and
// rules: usePassCheckIn and the pure PassFlow.
import React from 'react';
import { usePassCheckIn } from '../hooks/usePassCheckIn';
import { useCanScan } from '../hooks/useCanScan';
import { PassScanner, SCAN_ERRORS } from './PassScanner';
import { DIALOG_BUTTON as BUTTON } from './ModalDialog';

const INPUT =
  'min-h-[44px] min-w-0 rounded-lg border border-slate-300 bg-white px-3 font-mono text-sm uppercase focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-sky-300 sm:flex-1';

const TONE_CLASS = {
  ok: 'bg-ok-soft px-3 py-2 text-ok-ink',
  info: 'bg-brand-soft px-3 py-2 text-brand',
  warn: 'bg-warn-soft px-3 py-2 text-warn',
  neutral: 'text-ink',
};

const CodeField = ({ pass, canScan }) => {
  const off = Boolean(pass.paused);
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2 sm:flex">
      <input
        id="pass-code"
        ref={pass.input}
        value={pass.code}
        onChange={(e) => pass.setCode(e.target.value)}
        disabled={off}
        autoComplete="off"
        spellCheck={false}
        placeholder="XXXX-XXXX"
        aria-describedby="pass-status"
        className={INPUT}
      />
      <button
        type="submit"
        disabled={off || pass.busy}
        className={`${BUTTON} bg-brand text-white`}
      >
        Check in
      </button>
      {canScan && (
        <button
          type="button"
          disabled={off || pass.busy}
          onClick={pass.openScanner}
          className={`${BUTTON} col-span-2 border border-brand bg-white text-brand sm:col-span-1`}
        >
          Scan QR
        </button>
      )}
    </div>
  );
};

export const PassCheckIn = ({ eventId, ready, connected }) => {
  const pass = usePassCheckIn({
    ...{ eventId, ready, connected },
    scanErrors: SCAN_ERRORS,
  });
  const canScan = useCanScan();
  return (
    <form
      className="mt-3 grid gap-2 rounded-xl bg-brand-soft/60 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        pass.send(pass.code);
      }}
    >
      <label htmlFor="pass-code" className="text-xs font-semibold">
        Pass code
      </label>
      <CodeField pass={pass} canScan={canScan} />
      <p
        id="pass-status"
        ref={pass.status}
        tabIndex={-1}
        role="status"
        className={`min-h-[1.25rem] rounded-lg text-xs font-semibold ${TONE_CLASS[pass.tone]}`}
      >
        {pass.message}
      </p>
      {pass.scanning && (
        <PassScanner onCode={pass.scanned} onClose={pass.closeScanner} />
      )}
    </form>
  );
};
