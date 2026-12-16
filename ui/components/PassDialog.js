// The pass of one person in a native modal dialog: event, name, QR and the code to type.
// Opened with showModal (focus moves in, Esc closes); the list returns focus to the row's
// Pass button. Print shows only the ticket (client/main.css).
import React, { useRef } from 'react';
import { createPortal } from 'react-dom';
import { fullName } from '../../imports/lib/format';
import { qrForCode } from '../../imports/lib/pass-qr';
import { usePassIssue } from '../hooks/usePassIssue';
import { DIALOG_BUTTON as BUTTON, ModalDialog } from './ModalDialog';

const PassQr = ({ code }) => {
  const { size, path } = qrForCode(code);
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={`QR code of pass ${code}`}
      shapeRendering="crispEdges"
      className="mx-auto h-56 w-56"
    >
      <rect width={size} height={size} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
};

const IssueState = ({ issue }) => {
  if (issue.phase === 'ready') {
    return (
      <>
        <PassQr code={issue.code} />
        <p className="mt-3 text-center font-mono text-3xl font-bold tracking-widest">
          {issue.code}
        </p>
      </>
    );
  }
  return (
    <div className="grid h-64 place-items-center text-center text-sm text-muted">
      <p role="status">
        {issue.phase === 'loading' ? 'Creating the pass…' : issue.message}
      </p>
      {issue.phase === 'error' && (
        <button
          type="button"
          onClick={issue.retry}
          className={`${BUTTON} border border-line`}
        >
          Try again
        </button>
      )}
    </div>
  );
};

const PassActions = ({ ready, onClose }) => (
  <div className="pass-print-hide mt-5 flex justify-end gap-2">
    <button
      type="button"
      disabled={!ready}
      onClick={() => window.print()}
      className={`${BUTTON} border border-line`}
    >
      Print
    </button>
    <button
      type="button"
      onClick={onClose}
      className={`${BUTTON} bg-brand text-white`}
    >
      Close
    </button>
  </div>
);

export const PassDialog = ({ person, eventName, onClose }) => {
  const dialog = useRef(null);
  const issue = usePassIssue(person._id);
  // A direct child of <body>, so print can drop the whole app (#app) from the layout and
  // print one page with only the ticket (review 310d51c, B12).
  return createPortal(
    <ModalDialog
      dialogRef={dialog}
      labelledBy="pass-title"
      onClose={onClose}
      className="pass-print p-0"
    >
      <div className="rounded-t-2xl bg-brand px-5 py-4 text-white">
        <p className="text-xs font-semibold uppercase tracking-wide">
          {eventName}
        </p>
        <h2 id="pass-title" className="text-lg font-bold">
          Pass for {fullName(person)}
        </h2>
      </div>
      <div className="p-5">
        <IssueState issue={issue} />
        <PassActions
          ready={issue.phase === 'ready'}
          onClose={() => dialog.current.close()}
        />
      </div>
    </ModalDialog>,
    document.body
  );
};
