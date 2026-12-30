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
      <div className="flex items-center">
        <span
          className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium text-warning-text px-2.5 py-1 rounded-full bg-warning-dim border border-warning/30"
          title="Running in local developer sandbox. Add Clerk + Supabase keys to .env.local for private multi-user cloud accounts."
        >
          <CloudOff className="w-3 h-3" />
          <span>Local Dev</span>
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
    return <div className="w-9 h-9 rounded-full bg-surface animate-pulse" />;
  }

  if (isSignedIn) {
    return (
      <div className="flex items-center gap-1.5 sm:gap-2">
        {syncError ? (
          <button
            type="button"
            onClick={onRetrySync || undefined}
            className="hidden sm:flex items-center gap-1.5 px-2.5 min-h-[32px] rounded-full bg-destructive-dim border border-destructive/30 text-[11px] font-medium text-destructive-text hover:opacity-90 transition-opacity"
            title={syncError}
          >
            <AlertCircle className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Retry Sync</span>
          </button>
        ) : (
          <div
            className="hidden sm:flex items-center gap-1.5 px-2.5 min-h-[32px] rounded-full bg-surface border border-subtle text-[11px] font-medium text-text-sub"
            title={
              isSyncing
                ? 'Syncing with your private cloud account...'
                : isCloudSynced
                  ? 'All cards and stacks synced privately to your account'
                  : 'Connecting to cloud sync...'
            }
          >
            <Cloud
              className={`w-3.5 h-3.5 ${
                isSyncing
                  ? 'text-warning-text animate-spin'
                  : isCloudSynced
                    ? 'text-success-text'
                    : 'text-brand-text'
              }`}
            />
            <span className="hidden lg:inline">
              {isSyncing ? 'Syncing...' : isCloudSynced ? 'Synced' : 'Cloud'}
            </span>
          </div>
        )}

        {onOpenAccount && (
          <Button
            variant="ghost"
            size="icon"
            onClick={onOpenAccount}
            aria-label="Account, Privacy and Delete Data"
            title="Account, Privacy & Delete Data"
            className="w-9 h-9 text-text-sub hover:text-foreground flex-shrink-0"
          >
            <Settings className="w-4 h-4" />
          </Button>
        )}

        <UserButton
          appearance={{
            elements: {
              avatarBox: 'w-8 h-8 sm:w-9 sm:h-9 border border-subtle hover:scale-105 transition-transform'
            }
          }}
        />
      </div>
    );
  }

  return (
    <SignInButton mode="modal">
      <Button
        variant="secondary"
        size="sm"
        className="text-xs px-3 gap-1.5 hover:border-brand/40"
      >
        <LogIn className="w-3.5 h-3.5 text-brand-text" />
        <span>Sign In</span>
      </Button>
    </SignInButton>
  );
}
