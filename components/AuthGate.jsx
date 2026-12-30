'use client';

import React from 'react';
import Link from 'next/link';
import { NeuralStackLogo } from './NeuralStackLogo';
import { Button } from './ui/button';
import {
  Shield,
  Brain,
  Zap,
  Layers,
  Smartphone,
  ArrowRight,
  Lock,
  AlertTriangle
} from 'lucide-react';

export function AuthGate() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col justify-between selection:bg-brand/25 selection:text-brand-text">
      <header className="sticky top-0 z-30 border-b border-subtle bg-header-glass backdrop-blur-xl pt-safe">
        <div className="max-w-6xl mx-auto px-3 sm:px-6 h-[60px] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <NeuralStackLogo className="w-7 h-7 sm:w-8 sm:h-8 flex-shrink-0" />
            <span className="font-bold text-base sm:text-lg tracking-tight text-foreground truncate">
              <span>StackRecall</span>
              <span className="hidden sm:inline"> Pro</span>
            </span>
          </div>
          <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm" className="text-xs sm:text-sm px-2.5 sm:px-3">
                Sign In
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm" className="text-xs sm:text-sm font-semibold gap-1.5 px-3 sm:px-3.5">
                <span className="sm:hidden">Sign Up</span>
                <span className="hidden sm:inline">Create Account</span>
                <ArrowRight className="w-3.5 h-3.5 hidden sm:inline" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20 flex flex-col items-center text-center gap-10">
        <div className="space-y-5 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-brand-dim border border-brand/25 text-brand-text text-xs font-semibold">
            <Lock className="w-3.5 h-3.5" />
            <span>Private, Isolated Knowledge Stacks</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12] text-foreground">
            Your Personal Neuroscience Learning OS
          </h1>
          <p className="text-sm sm:text-base text-text-sub leading-relaxed max-w-xl mx-auto">
            Focus sprints, 15-second hippocampal gap pauses, closed-book Feynman blurts, and spaced repetition — strictly private to your account and built to sync across web, iOS, and Android.
          </p>
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/sign-up" className="w-full sm:w-auto">
              <Button size="lg" className="w-full sm:w-auto gap-2">
                <span>Get Started Free</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
            <Link href="/sign-in" className="w-full sm:w-auto">
              <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                Sign In to Your Stack
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full text-left">
          <div className="p-5 rounded-xl border border-subtle bg-elevated shadow-card space-y-2.5">
            <span className="w-9 h-9 rounded-md bg-brand-dim border border-brand/25 flex items-center justify-center text-brand-text">
              <Brain className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-sm text-foreground">Gap-Pause Sprints</h3>
            <p className="text-xs text-text-sub leading-relaxed">
              Timed deep focus sessions with 15-second replay pauses to commit concepts to long-term memory.
            </p>
          </div>
          <div className="p-5 rounded-xl border border-subtle bg-elevated shadow-card space-y-2.5">
            <span className="w-9 h-9 rounded-md bg-success-dim border border-success/25 flex items-center justify-center text-success-text">
              <Layers className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-sm text-foreground">1-3-7-21 Recall</h3>
            <p className="text-xs text-text-sub leading-relaxed">
              Closed-book Feynman blurts scheduled automatically by spaced-decay retention curves.
            </p>
          </div>
          <div className="p-5 rounded-xl border border-subtle bg-elevated shadow-card space-y-2.5">
            <span className="w-9 h-9 rounded-md bg-warning-dim border border-warning/30 flex items-center justify-center text-warning-text">
              <Shield className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-sm text-foreground">Strict Privacy</h3>
            <p className="text-xs text-text-sub leading-relaxed">
              Row-level database isolation keyed to your identity. Only you can read, edit, export, or delete your data.
            </p>
          </div>
          <div className="p-5 rounded-xl border border-subtle bg-elevated shadow-card space-y-2.5">
            <span className="w-9 h-9 rounded-md bg-neural-dim border border-neural/25 flex items-center justify-center text-neural-text">
              <Smartphone className="w-4 h-4" />
            </span>
            <h3 className="font-bold text-sm text-foreground">Native-Ready Sync</h3>
            <p className="text-xs text-text-sub leading-relaxed">
              Versioned REST API with Bearer JWT auth and delta sync designed for Android &amp; iOS apps.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-subtle py-5 px-4 pb-safe text-center text-xs text-text-ter flex flex-wrap items-center justify-center gap-4">
        <span>StackRecall Pro</span>
        <Link href="/help" className="hover:text-foreground transition-colors">
          Science Guide &amp; Help
        </Link>
        <span className="inline-flex items-center gap-1">
          <Zap className="w-3 h-3 text-brand-text" />
          Encrypted Cloud Sync
        </span>
      </footer>
    </div>
  );
}

export function ConfigRequiredGate() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex items-center justify-center p-4">
      <div className="max-w-lg w-full rounded-xl border border-warning/35 bg-elevated p-6 sm:p-8 space-y-4 shadow-modal">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-6 h-6 text-warning-text flex-shrink-0" />
          <h1 className="text-lg font-bold text-foreground">Production Setup Required</h1>
        </div>
        <p className="text-xs sm:text-sm text-text-sub leading-relaxed">
          StackRecall Pro is running in production mode without authentication keys configured. Multi-user access is disabled until Clerk and Supabase environment variables are set.
        </p>
        <div className="p-3.5 rounded-lg bg-surface border border-subtle text-[11px] font-mono text-text-sub space-y-1">
          <div>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</div>
          <div>CLERK_SECRET_KEY</div>
          <div>NEXT_PUBLIC_SUPABASE_URL</div>
          <div>SUPABASE_SERVICE_ROLE_KEY</div>
        </div>
        <p className="text-xs text-text-ter">
          See <code className="text-foreground font-mono">.env.example</code> and run <code className="text-foreground font-mono">supabase/schema.sql</code> in your Supabase SQL Editor.
        </p>
      </div>
    </div>
  );
}
