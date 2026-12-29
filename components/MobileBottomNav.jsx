'use client';

import React from 'react';
import Link from 'next/link';
import { Layers, Zap, Play, FileText, HelpCircle } from 'lucide-react';

/**
 * MobileBottomNav — Native-pattern bottom tab bar (< 768px).
 * Mirrors iOS TabView & Android Material 3 NavigationBar with safe-area bottom inset
 * and >= 48px touch targets inside the thumb zone.
 */
export function MobileBottomNav({
  currentView,
  dueCount = 0,
  onSelectDeck,
  onStartRecall,
  onStartSprint,
  onOpenLogs,
}) {
  const isDeckActive = currentView === 'command-deck';
  const isRecallActive = currentView === 'recall';

  return (
    <nav
      aria-label="Primary mobile navigation"
      className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-subtle bg-header-glass backdrop-blur-xl pb-safe"
    >
      <div className="grid grid-cols-5 items-center h-16 px-1">
        {/* Tab 1: Deck */}
        <button
          type="button"
          onClick={onSelectDeck}
          aria-current={isDeckActive ? 'page' : undefined}
          className={`flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            isDeckActive ? 'text-brand-text font-semibold' : 'text-text-ter hover:text-foreground'
          }`}
        >
          <Layers className="w-5 h-5" strokeWidth={isDeckActive ? 2.2 : 1.8} />
          <span className="text-[11px] leading-none">Deck</span>
        </button>

        {/* Tab 2: Recall */}
        <button
          type="button"
          onClick={onStartRecall}
          aria-current={isRecallActive ? 'page' : undefined}
          className={`relative flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
            isRecallActive ? 'text-brand-text font-semibold' : 'text-text-ter hover:text-foreground'
          }`}
        >
          <span className="relative">
            <Zap className="w-5 h-5" strokeWidth={isRecallActive ? 2.2 : 1.8} />
            {dueCount > 0 && (
              <span
                aria-label={`${dueCount} due`}
                className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-warning text-white text-[10px] font-bold flex items-center justify-center tabular-nums"
              >
                {dueCount > 9 ? '9+' : dueCount}
              </span>
            )}
          </span>
          <span className="text-[11px] leading-none">Recall</span>
        </button>

        {/* Tab 3 (Center Primary Action): Start Focus Sprint */}
        <div className="flex items-center justify-center">
          <button
            type="button"
            onClick={onStartSprint}
            aria-label="Start Focus Sprint"
            className="w-12 h-12 -mt-4 rounded-full bg-brand hover:bg-brand-hover text-white shadow-elevated flex items-center justify-center transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background border-4 border-background"
          >
            <Play className="w-5 h-5 fill-current ml-0.5" />
          </button>
        </div>

        {/* Tab 4: Logs */}
        <button
          type="button"
          onClick={onOpenLogs}
          className="flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-text-ter hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <FileText className="w-5 h-5" strokeWidth={1.8} />
          <span className="text-[11px] leading-none">Logs</span>
        </button>

        {/* Tab 5: Guide / Help */}
        <Link
          href="/help"
          className="flex flex-col items-center justify-center gap-1 min-h-[48px] rounded-md text-text-ter hover:text-foreground transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <HelpCircle className="w-5 h-5" strokeWidth={1.8} />
          <span className="text-[11px] leading-none">Guide</span>
        </Link>
      </div>
    </nav>
  );
}
