'use client';

import React from 'react';
import Link from 'next/link';
import { NeuralStackLogo } from '../components/NeuralStackLogo';
import { Button } from '../components/ui/button';
import { Badge } from '../components/ui/badge';

export default function NotFound() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col items-center justify-center p-6 text-center select-none">
      <div className="w-full max-w-md p-8 rounded-xl bg-elevated border border-subtle shadow-modal space-y-6">
        <div className="flex justify-center">
          <NeuralStackLogo className="w-16 h-16" animated={false} />
        </div>

        <div className="space-y-2.5">
          <Badge variant="default">404 · Memory Path Unmapped</Badge>
          <h1 className="text-xl font-bold tracking-tight text-foreground">
            Concept Not Found
          </h1>
          <p className="text-sm text-text-sub leading-relaxed">
            The study view or card route you requested does not exist or moved to another workspace.
          </p>
        </div>

        <div className="pt-1">
          <Link href="/">
            <Button className="font-semibold px-6">
              Return to Command Deck
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
