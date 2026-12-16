// A native <dialog> opened as a modal when it mounts (focus moves in, Esc closes, the page
// behind is inert). The parent keeps the ref to close it and returns focus on onClose.
import React, { useEffect } from 'react';

export const DIALOG_BUTTON =
  'min-h-[44px] rounded-lg px-4 text-sm font-bold focus-visible:outline focus-visible:outline-[3px] focus-visible:outline-sky-300 disabled:opacity-50';

export const ModalDialog = ({
  dialogRef,
  labelledBy,
  onClose,
  onCancel,
  className,
  children,
}) => {
  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal();
  }, [dialogRef]);
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onClose={onClose}
      onCancel={onCancel}
      className={`w-[min(440px,calc(100vw-32px))] rounded-2xl bg-white text-ink shadow-xl backdrop:bg-slate-900/40 ${className}`}
    >
      {children}
    </dialog>
  );
};
