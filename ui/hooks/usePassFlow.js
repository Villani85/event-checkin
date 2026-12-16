// React side of a pass check-in. The rules live in the pure PassFlow (imports/lib/pass-flow.js);
// this hook gives it the live context: the connection is read from Meteor at the moment it is
// needed (not from the last render), and a Tracker autorun tells the flow about every
// connection change at once. One flow per mount: AttendeeList is remounted per event, and
// unmounting disposes the flow, so no old answer can reach a new event.
import { Meteor } from 'meteor/meteor';
import { Tracker } from 'meteor/tracker';
import { useEffect, useRef, useState } from 'react';
import { createPassFlow } from '../../imports/lib/pass-flow';

export const usePassFlow = ({ eventId, ready }) => {
  const [state, setState] = useState({ status: 'idle' });
  const readiness = useRef({ eventId, ready });
  readiness.current = { eventId, ready };
  const flowRef = useRef(null);
  if (!flowRef.current) {
    flowRef.current = createPassFlow({
      call: (name, ...args) => Meteor.callAsync(name, ...args),
      getContext: () => ({
        ...readiness.current,
        connected: Meteor.status().connected,
      }),
      onChange: setState,
    });
  }
  const flow = flowRef.current;

  useEffect(() => flow.contextChanged(), [flow, eventId, ready]);
  useEffect(() => {
    const watcher = Tracker.autorun(() => {
      Meteor.status();
      flow.contextChanged();
    });
    return () => {
      watcher.stop();
      flow.dispose();
    };
  }, [flow]);

  return { state, submit: (raw) => flow.submit(raw) };
};
