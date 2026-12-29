'use client';

import React, { useState, useEffect } from 'react';
import { useUser, UserButton, SignInButton } from '@clerk/nextjs';
import { Button } from './ui/button';
import { LogIn, Cloud, CloudOff, AlertCircle, Settings } from 'lucide-react';

export function AuthControls({
  isCloudSynced = false,
  isSyncing = false,
  syncError = null,
  onRetrySync = null,
  onOpenAccount = null
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const hasClerk = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes('your_')
  );

  if (!hasClerk) {
    return (
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1 text-[10px] text-amber-300 px-2 py-1 rounded-md bg-amber-500/10 border border-amber-500/30"
          title="Running in local developer sandbox. Add Clerk + Supabase keys to .env.local for private multi-user cloud accounts."
        >
          <CloudOff className="w-3 h-3 text-amber-400" />
          <span className="hidden sm:inline">Local Dev</span>
        </span>
      </div>
    );
  }

  return (
    <ClerkAuthInner
      isCloudSynced={isCloudSynced}
      isSyncing={isSyncing}
      syncError={syncError}
      onRetrySync={onRetrySync}
      onOpenAccount={onOpenAccount}
    />
  );
}

function ClerkAuthInner({ isCloudSynced, isSyncing, syncError, onRetrySync, onOpenAccount }) {
  const { isLoaded, isSignedIn } = useUser();

  if (!isLoaded) {
    return <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-surface animate-pulse" />;
  }

  if (isSignedIn) {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2">
        {syncError ? (
          <button
            type="button"
            onClick={onRetrySync || undefined}
            className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-500/10 border border-red-500/30 text-[11px] text-red-300 hover:bg-red-500/20 transition-colors"
            title={syncError}
          >
            <AlertCircle className="w-3 h-3" />
            <span className="hidden md:inline">Retry Sync</span>
          </button>
        ) : (
          <div
            className="hidden sm:flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-surface border border-subtle text-[11px] text-text-sub"
            title={
              isSyncing
                ? 'Syncing with your private cloud account...'
                : isCloudSynced
                  ? 'All cards and stacks synced privately to your account'
                  : 'Connecting to cloud sync...'
            }
          >
            <Cloud
              className={`w-3 h-3 ${
                isSyncing
                  ? 'text-amber-400 animate-spin'
                  : isCloudSynced
                    ? 'text-emerald-400'
                    : 'text-indigo-400'
              }`}
            />
            <span className="hidden md:inline">
              {isSyncing ? 'Syncing...' : isCloudSynced ? 'Synced' : 'Cloud'}
            </span>
          </div>
        )}

        {onOpenAccount && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenAccount}
            title="Account, Privacy & Delete Data"
            className="w-8 h-8 sm:w-9 sm:h-9 text-text-sub hover:text-foreground"
          >
            <Settings className="w-4 h-4" />
          </Button>
        )}

        <UserButton
          appearance={{
            elements: {
              avatarBox: 'w-7 h-7 sm:w-8 sm:h-8 border border-subtle hover:scale-105 transition-transform'
            }
          }}
        />
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5">
      <SignInButton mode="modal">
        <Button
          variant="secondary"
          size="sm"
          className="text-xs px-2.5 sm:px-3 gap-1.5 hover:border-indigo-500/40"
        >
          <LogIn className="w-3.5 h-3.5 text-indigo-400" />
          <span>Sign In</span>
        </Button>
      </SignInButton>
    </div>
  );
}
