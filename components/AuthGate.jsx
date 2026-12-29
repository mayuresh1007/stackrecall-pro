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
    <div className="min-h-screen bg-background text-foreground flex flex-col justify-between selection:bg-indigo-500/30 selection:text-indigo-300">
      <header className="border-b border-subtle bg-background/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <NeuralStackLogo className="w-8 h-8" />
            <span className="font-bold text-lg tracking-tight text-foreground">StackRecall Pro</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/sign-in">
              <Button variant="ghost" size="sm" className="text-xs sm:text-sm">
                Sign In
              </Button>
            </Link>
            <Link href="/sign-up">
              <Button size="sm" className="text-xs sm:text-sm font-semibold gap-1.5">
                <span>Create Account</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-20 flex flex-col items-center text-center gap-10">
        <div className="space-y-4 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold">
            <Lock className="w-3.5 h-3.5" />
            <span>Private, Single-User Isolated Knowledge Stacks</span>
          </div>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight text-foreground">
            Your Personal Neuroscience Learning OS
          </h1>
          <p className="text-sm sm:text-base text-text-sub leading-relaxed">
            Every account has its own strictly isolated cloud database. Focus sprints, hippocampal gap pauses, Feynman blurts, and spaced repetition cards stay private to you and sync cleanly across devices.
          </p>
          <div className="pt-3 flex flex-col sm:flex-row items-center justify-center gap-3">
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
          <div className="p-5 rounded-2xl border border-subtle bg-elevated space-y-2">
            <Brain className="w-5 h-5 text-indigo-400" />
            <h3 className="font-bold text-sm text-foreground">Gap-Pause Sprints</h3>
            <p className="text-xs text-text-sub leading-relaxed">
              Timed deep focus sessions with 15-second replay pauses to commit concepts to long-term memory.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-subtle bg-elevated space-y-2">
            <Layers className="w-5 h-5 text-emerald-400" />
            <h3 className="font-bold text-sm text-foreground">1-3-7-21 Recall</h3>
            <p className="text-xs text-text-sub leading-relaxed">
              Closed-book Feynman blurts scheduled automatically by spaced-decay retention curves.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-subtle bg-elevated space-y-2">
            <Shield className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-sm text-foreground">Strict Account Privacy</h3>
            <p className="text-xs text-text-sub leading-relaxed">
              Row-level database isolation keyed to your identity. Only you can read, edit, export, or delete your data.
            </p>
          </div>
          <div className="p-5 rounded-2xl border border-subtle bg-elevated space-y-2">
            <Smartphone className="w-5 h-5 text-cyan-400" />
            <h3 className="font-bold text-sm text-foreground">Mobile-Ready Sync</h3>
            <p className="text-xs text-text-sub leading-relaxed">
              Built on a versioned REST API with Bearer JWT auth and delta sync ready for native Android &amp; iOS apps.
            </p>
          </div>
        </div>
      </main>

      <footer className="border-t border-subtle py-5 px-4 text-center text-xs text-text-ter flex flex-wrap items-center justify-center gap-4">
        <span>StackRecall Pro</span>
        <Link href="/help" className="hover:text-foreground transition-colors">
          Science Guide &amp; Help
        </Link>
        <span className="inline-flex items-center gap-1">
          <Zap className="w-3 h-3 text-indigo-400" />
          Encrypted Cloud Sync
        </span>
      </footer>
    </div>
  );
}

export function ConfigRequiredGate() {
  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-4">
      <div className="max-w-lg w-full rounded-2xl border border-amber-500/30 bg-elevated p-6 sm:p-8 space-y-4 shadow-xl">
        <div className="flex items-center gap-3">
          <AlertTriangle className="w-6 h-6 text-amber-400 flex-shrink-0" />
          <h1 className="text-lg font-bold text-foreground">Production Setup Required</h1>
        </div>
        <p className="text-xs sm:text-sm text-text-sub leading-relaxed">
          StackRecall Pro is running in production mode without authentication keys configured. To protect individual user data, multi-user access is disabled until Clerk and Supabase environment variables are set.
        </p>
        <div className="p-3.5 rounded-xl bg-surface border border-subtle text-[11px] font-mono text-text-sub space-y-1">
          <div>NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</div>
          <div>CLERK_SECRET_KEY</div>
          <div>NEXT_PUBLIC_SUPABASE_URL</div>
          <div>SUPABASE_SERVICE_ROLE_KEY</div>
        </div>
        <p className="text-xs text-text-ter">
          See <code className="text-foreground">.env.example</code> and run <code className="text-foreground">supabase/schema.sql</code> in your Supabase SQL Editor.
        </p>
      </div>
    </div>
  );
}
