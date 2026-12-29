import { clerkMiddleware } from '@clerk/nextjs/server';
import { NextResponse } from 'next/server';

const hasClerkKeys = Boolean(
  process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
  process.env.CLERK_SECRET_KEY &&
  !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes('your_') &&
  !process.env.CLERK_SECRET_KEY.includes('your_')
);

/**
 * Next.js 16 Proxy (replaces middleware.js).
 *
 * Runs clerkMiddleware across pages and /api/* routes so auth() works for BOTH:
 *   - Browser session cookies (Next.js Web App)
 *   - Authorization: Bearer <clerk-jwt> headers (Future Android / iOS Native Apps)
 *
 * NOTE: We intentionally do NOT call auth.protect() on /api/* because Clerk's
 * auth.protect() returns 404 for non-document requests. Every private API route
 * calls requireAuth(req) explicitly and returns a standard 401 JSON envelope.
 */
export default function proxy(req, evt) {
  if (!hasClerkKeys) {
    return NextResponse.next();
  }
  return clerkMiddleware()(req, evt);
}

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    // Always run for API routes (cookie + Bearer JWT verification)
    '/(api|trpc)(.*)',
  ],
};
