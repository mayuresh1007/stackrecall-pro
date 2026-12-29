'use client';

import React, { useEffect } from 'react';
import { NeuralStackLogo } from '../components/NeuralStackLogo';
import { Button } from '../components/ui/button';

export default function GlobalError({ error, reset }) {
  useEffect(() => {
    console.error('StackRecall App Error Boundary caught:', error);
  }, [error]);

  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="w-full max-w-md p-8 rounded-xl bg-elevated border border-subtle shadow-modal space-y-6">
        <div className="flex justify-center">
          <div className="relative">
            <NeuralStackLogo className="w-16 h-16" animated={false} />
            <span className="absolute -top-1 -right-1 w-3.5 h-3.5 rounded-full bg-warning ring-4 ring-elevated" />
          </div>
        </div>

        <div className="space-y-2">
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Session Interrupted
          </h1>
          <p className="text-sm text-text-sub leading-relaxed">
            A temporary glitch occurred in the learning engine. Your concepts and activity logs remain preserved.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
          <Button onClick={() => reset()} className="font-semibold">
            Recover Workspace
          </Button>
          <Button variant="secondary" onClick={() => window.location.reload()}>
            Reload App
          </Button>
        </div>
      </div>
    </div>
  );
}
