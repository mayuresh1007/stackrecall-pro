'use client';

import React from 'react';
import Link from 'next/link';
import { NeuralStackLogo } from '../components/NeuralStackLogo';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-root text-foreground flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="w-full max-w-md p-8 rounded-2xl bg-surface border border-subtle shadow-2xl space-y-6">
        <div className="flex justify-center">
          <NeuralStackLogo className="w-16 h-16" />
        </div>

        <div className="space-y-2">
          <div className="inline-block px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-semibold">
            404 — Memory Path Unmapped
          </div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Concept Not Found
          </h1>
          <p className="text-sm text-text-sec leading-relaxed">
            The study view or card route you requested does not exist or was moved to another folder.
          </p>
        </div>

        <div className="pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs tracking-wide transition-colors shadow-lg shadow-indigo-500/20"
          >
            Return to Command Deck
          </Link>
        </div>
      </div>
    </div>
  );
}
