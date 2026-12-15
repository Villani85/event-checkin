// Brand, page title and the live connection state (real-time updates need DDP).
import React from 'react';
import { Meteor } from 'meteor/meteor';
import { useTracker } from 'meteor/react-meteor-data';

const BrandMark = () => (
  <span aria-hidden="true" className="relative inline-block h-7 w-8">
    <span className="absolute left-2 top-0.5 h-4 w-6 -skew-x-[25deg] rounded-md bg-gradient-to-br from-sky-500 to-blue-800" />
    <span className="absolute left-0 top-3 h-4 w-6 -skew-x-[25deg] rounded-md bg-gradient-to-br from-emerald-500 to-teal-400 opacity-90" />
  </span>
);

const ConnectionStatus = () => {
  const connected = useTracker(() => Meteor.status().connected, []);
  const style = connected ? 'bg-ok-soft text-ok-ink' : 'bg-warn-soft text-warn';
  return (
    <span
      role="status"
      className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${style}`}
    >
      <span aria-hidden="true">● </span>
      {connected ? 'Live' : 'Reconnecting…'}
    </span>
  );
};

export const AppHeader = () => (
  <header className="flex flex-wrap items-center justify-between gap-3">
    <div className="flex items-center gap-3">
      <BrandMark />
      <div>
        <p className="text-[11px] font-extrabold tracking-[0.12em] text-brand">
          EVENTFLOW · SMART CHECK-IN
        </p>
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">
          Event Check-in
        </h1>
        <p className="mt-1 hidden text-sm text-slate-600 sm:block">
          Manage attendance from one workspace.
        </p>
      </div>
    </div>
    <ConnectionStatus />
  </header>
);
