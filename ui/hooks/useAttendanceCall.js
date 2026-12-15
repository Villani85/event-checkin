// Calls an attendance method and turns the answer into short, honest feedback.
// true = saved (the live list shows it); false = valid no-op: the state already changed or
// the action is not available yet, so the clock is sampled again; an error is shown as is.
import { Meteor } from 'meteor/meteor';
import { useState } from 'react';

export const NO_OP_MESSAGE =
  'Attendance already changed or not available yet. Check the current status.';

export const useAttendanceCall = (clock) => {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const run = async (method, args) => {
    setPending(true);
    setMessage('');
    try {
      const changed = await Meteor.callAsync(method, ...args);
      if (!changed) {
        setMessage(NO_OP_MESSAGE);
        clock.resync();
      }
    } catch (error) {
      setMessage(`Not saved: ${error.reason || error.message}`);
    } finally {
      setPending(false);
    }
  };
  return { pending, message, run };
};
