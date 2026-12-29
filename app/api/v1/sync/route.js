import { NextResponse } from 'next/server';
import {
  requireAuth,
  ensureUserRecord,
  withCors,
  corsPreflight,
  handleRouteError
} from '../../../../lib/auth';
import { getSyncSnapshot } from '../../../../lib/db';

export async function OPTIONS(req) {
  return corsPreflight(req);
}

/**
 * Unified bootstrap & delta sync endpoint for Web, Android, and iOS clients.
 * GET /api/v1/sync            -> Full snapshot of the signed-in user's private workspace
 * GET /api/v1/sync?since=ISO  -> Only rows modified/deleted since that serverTime cursor
 */
export async function GET(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    await ensureUserRecord(userId, { seedDefaults: true });

    const { searchParams } = new URL(req.url);
    const since = searchParams.get('since');
    const snapshot = await getSyncSnapshot(userId, since);

    return withCors(NextResponse.json(snapshot), req);
  } catch (error) {
    return handleRouteError('API:v1/sync:GET', error, req);
  }
}
