// Issues (or reads back) the pass of one person when the dialog opens. An answer that
// arrives after the dialog closed is dropped. Errors are read by their code.
import { Meteor } from 'meteor/meteor';
import { useCallback, useEffect, useRef, useState } from 'react';

const ISSUE_ERRORS = {
  'too-many-requests': 'Too many attempts. Wait a few seconds.',
  'pass-unavailable': 'Passes are not available right now.',
};

export const usePassIssue = (personId) => {
  const [state, setState] = useState({ phase: 'loading' });
  const alive = useRef(true);
  const load = useCallback(async () => {
    setState({ phase: 'loading' });
    try {
      const answer = await Meteor.callAsync('pass.issue', personId);
      if (!alive.current) return;
      setState(
        answer
          ? { phase: 'ready', code: answer.code }
          : { phase: 'error', message: 'This person is no longer registered.' }
      );
    } catch (error) {
      if (!alive.current) return;
      const message =
        ISSUE_ERRORS[error?.error] || 'Could not create the pass. Try again.';
      setState({ phase: 'error', message });
    }
  }, [personId]);
  useEffect(() => {
    alive.current = true;
    load();
    return () => {
      alive.current = false;
    };
  }, [load]);
  return { ...state, retry: load };
};
