'use client';

import React, { useEffect } from 'react';
import { NeuralStackLogo } from '../components/NeuralStackLogo';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error('StackRecall App Error Boundary caught:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-root text-foreground flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="w-full max-w-md p-8 rounded-2xl bg-surface border border-subtle shadow-2xl space-y-6">
        <div className="flex justify-center">
          <div className="relative">
            <NeuralStackLogo className="w-16 h-16 animate-pulse" />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-amber-500 ring-4 ring-surface" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Session Interrupted
          </h1>
          <p className="text-sm text-text-sec leading-relaxed">
            A temporary glitch occurred in the learning engine. Your stored concepts and activity logs remain safely preserved in local storage.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
          <button
            onClick={() => reset()}
            className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs tracking-wide transition-colors shadow-lg shadow-indigo-500/20"
          >
            Recover Workspace
          </button>
          <button
            onClick={() => window.location.reload()}
            className="px-5 py-2.5 rounded-xl bg-elevated hover:bg-hover border border-subtle text-text-sec hover:text-foreground text-xs font-semibold transition-colors"
          >
            Reload App
          </button>
        </div>
      </div>
    </div>
  );
}
