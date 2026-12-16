// Camera scanner in a native modal dialog. The typed form behind it is inert, so every way
// out (Stop, Esc, "Type the code instead", a camera error) closes the dialog and the panel
// moves focus back to the code field; the last scanner error stays in the panel's status.
import React, { useRef, useState } from 'react';
import { useQrScanner } from '../hooks/useQrScanner';
import { DIALOG_BUTTON as BUTTON, ModalDialog } from './ModalDialog';

export const SCAN_ERRORS = {
  denied: 'Camera permission denied. Type the code instead.',
  unavailable: 'Camera not available. Type the code instead.',
  read: 'Could not read the camera. Type the code instead.',
};

const scanText = (error, phase) => {
  if (error) return SCAN_ERRORS[error];
  return phase === 'scanning'
    ? 'Point the camera at the QR code.'
    : 'Starting camera…';
};

// Camera picture with an aiming frame as in the mockup. The frame only guides the
// operator: the detector reads the whole picture.
const CameraView = ({ video }) => (
  <div className="relative mt-3 overflow-hidden rounded-xl bg-slate-900">
    <video
      ref={video}
      muted
      playsInline
      aria-hidden="true"
      className="aspect-[4/3] w-full object-cover"
    />
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-[18%] rounded-xl border-4 border-emerald-400"
    />
  </div>
);

export const PassScanner = ({ onCode, onClose }) => {
  const dialog = useRef(null);
  const [error, setError] = useState(null);
  const { video, phase, stop } = useQrScanner({ onCode, onError: setError });
  // Esc fires cancel before close; the session ends here, not when React unmounts.
  const close = () => {
    stop();
    dialog.current.close();
  };
  const text = scanText(error, phase);
  return (
    <ModalDialog
      dialogRef={dialog}
      labelledBy="scan-title"
      onClose={() => onClose(error)}
      onCancel={stop}
      className="p-5"
    >
      <h2 id="scan-title" className="text-lg font-bold">
        Scan a pass
      </h2>
      <CameraView video={video} />
      <p role="status" className="mt-3 text-sm">
        {text}
      </p>
      <div className="mt-4 flex sm:justify-end">
        <button
          type="button"
          onClick={close}
          className={`${BUTTON} w-full sm:w-auto ${error ? 'bg-brand text-white' : 'border border-line'}`}
        >
          {error ? 'Type the code instead' : 'Stop'}
        </button>
      </div>
    </ModalDialog>
  );
};
