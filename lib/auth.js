/**
 * Shared Server Auth, CORS, Error Handling & Onboarding Helpers.
 *
 * Works seamlessly for BOTH:
 * 1. Next.js Web App (Clerk HTTP-only session cookie)
 * 2. Future Native Android & iOS Apps (Authorization: Bearer <clerk-jwt>)
 */

import { NextResponse } from 'next/server';
import { auth, currentUser } from '@clerk/nextjs/server';
import {
  DbError,
  getUser,
  upsertUser,
  markUserOnboarded,
  createSubject,
  createCard,
  createLog,
  saveStats
} from './db';
import { createStarterBundle } from './defaults';

export function isClerkConfigured() {
  const pk = process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
  const sk = process.env.CLERK_SECRET_KEY;
  return Boolean(pk && sk && !pk.includes('your_') && !sk.includes('your_'));
}

export function isProduction() {
  return process.env.NODE_ENV === 'production';
}

// ------------------------------------------------------------------------------
// CORS (Allow-listed origins for future mobile / hybrid webviews & Expo Web)
// ------------------------------------------------------------------------------
function getAllowedOrigins() {
  const raw = [
    process.env.NEXT_PUBLIC_APP_URL,
    ...(process.env.ALLOWED_ORIGINS || '').split(',')
  ]
    .map(s => (s || '').trim())
    .filter(Boolean);
  return new Set(raw);
}

export function withCors(response, req) {
  const origin = req?.headers?.get?.('origin');
  if (origin && getAllowedOrigins().has(origin)) {
    response.headers.set('Access-Control-Allow-Origin', origin);
    response.headers.set('Vary', 'Origin');
    response.headers.set('Access-Control-Allow-Credentials', 'true');
  }
  response.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  response.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Client-Platform');
  response.headers.set('Cache-Control', 'no-store');
  return response;
}

export function corsPreflight(req) {
  return withCors(new NextResponse(null, { status: 204 }), req);
}

// ------------------------------------------------------------------------------
// Standardized JSON Error Helper
// ------------------------------------------------------------------------------
export function apiError(code, message, status = 400, req = null) {
  const res = NextResponse.json(
    {
      error: code,
      code,
      message
    },
    { status }
  );
  return req ? withCors(res, req) : res;
}

export function handleRouteError(context, error, req = null) {
  if (error instanceof DbError) {
    return apiError(error.code, error.message, error.status, req);
  }
  console.error(`[${context}] Error:`, error);
  return apiError('INTERNAL_ERROR', error?.message || 'Internal server error', 500, req);
}

// ------------------------------------------------------------------------------
// Strict Authentication Guard (Cookie on Web, Bearer JWT on Android / iOS)
// ------------------------------------------------------------------------------
export async function requireAuth(req = null) {
  if (!isClerkConfigured()) {
    return {
      userId: null,
      response: apiError(
        isProduction() ? 'AUTH_NOT_CONFIGURED' : 'AUTH_UNAVAILABLE',
        isProduction()
          ? 'Authentication service is not configured on this server.'
          : 'Clerk keys are not configured in .env.local. Running in local dev mode.',
        isProduction() ? 503 : 401,
        req
      )
    };
  }

  let authData;
  try {
    authData = await auth();
  } catch (err) {
    console.warn('[Auth] Verification failed:', err.message);
    return {
      userId: null,
      response: apiError('UNAUTHORIZED', 'Invalid or expired session token.', 401, req)
    };
  }

  const userId = authData?.userId;
  if (!userId) {
    return {
      userId: null,
      response: apiError('UNAUTHORIZED', 'Authentication required. Please sign in.', 401, req)
    };
  }

  return { userId, response: null };
}

// ------------------------------------------------------------------------------
// Idempotent User Provisioning & One-Time Starter Workspace Seeding
//
// Ensures:
// 1. A user row ALWAYS exists in DB before any FK-dependent write (even if a
//    mobile client hits /api/v1/cards before /api/v1/me).
// 2. Starter subjects/cards are seeded EXACTLY ONCE when onboarded_at is null,
//    using globally unique UUIDs so accounts never collide or re-seed deleted cards.
// ------------------------------------------------------------------------------
export async function ensureUserRecord(userId, { seedDefaults = true } = {}) {
  let user = await getUser(userId);
  if (!user) {
    let clerkUser = null;
    try {
      clerkUser = await currentUser();
    } catch (_) {}

    const email = clerkUser?.emailAddresses?.[0]?.emailAddress || '';
    const name = clerkUser
      ? `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim()
      : '';

    user = await upsertUser(userId, { email, name });
  }

  if (seedDefaults && !user.onboarded_at) {
    const starter = createStarterBundle();
    for (const subj of starter.subjects) {
      await createSubject(userId, subj);
    }
    for (const card of starter.cards) {
      await createCard(userId, card);
    }
    for (const log of starter.logs) {
      await createLog(userId, log);
    }
    await saveStats(userId, starter.stats);
    user = (await markUserOnboarded(userId)) || user;
  }

  return user;
}

// ------------------------------------------------------------------------------
// Safe Request JSON Parser
// ------------------------------------------------------------------------------
export async function readJsonBody(req) {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
