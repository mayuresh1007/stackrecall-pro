'use client';

import { SignUp } from '@clerk/nextjs';
import Link from 'next/link';
import { NeuralStackLogo } from '../../../components/NeuralStackLogo';
import { Button } from '../../../components/ui/button';

const hasClerkKey = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes('your_')
);

export default function SignUpPage() {
  return (
    <div className="min-h-[100dvh] bg-background text-foreground flex flex-col justify-center items-center p-4 pt-safe pb-safe selection:bg-brand/25 selection:text-brand-text">
      <div className="mb-6 flex flex-col items-center gap-2 text-center">
        <Link href="/" className="flex items-center gap-2 group">
          <NeuralStackLogo className="w-10 h-10 group-hover:scale-105 transition-transform" />
          <span className="font-bold text-2xl tracking-tight text-foreground">StackRecall Pro</span>
        </Link>
        <p className="text-xs text-text-sub max-w-sm">
          Create your private account to unlock personalized focus sprints, gap pauses, and cross-device spaced repetition.
        </p>
      </div>

      {hasClerkKey ? (
        <div className="w-full max-w-md flex justify-center">
          <SignUp
            routing="path"
            path="/sign-up"
            signInUrl="/sign-in"
            fallbackRedirectUrl="/"
          />
        </div>
      ) : (
        <div className="w-full max-w-md rounded-2xl border border-subtle bg-elevated p-6 text-center space-y-4 shadow-lg">
          <h2 className="text-base font-bold text-foreground">Authentication Keys Not Configured</h2>
          <p className="text-xs text-text-sub leading-relaxed">
            Add <code className="px-1.5 py-0.5 rounded bg-surface border border-subtle">NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY</code> and{' '}
            <code className="px-1.5 py-0.5 rounded bg-surface border border-subtle">CLERK_SECRET_KEY</code> to{' '}
            <code className="px-1.5 py-0.5 rounded bg-surface border border-subtle">.env.local</code> to enable individual sign-ups.
          </p>
          <Link href="/">
            <Button variant="secondary" size="sm">Back to App</Button>
          </Link>
        </div>
      )}
    </div>
  );
}
