import { NextResponse } from 'next/server';
import {
  requireAuth,
  ensureUserRecord,
  withCors,
  corsPreflight,
  apiError,
  handleRouteError,
  readJsonBody
} from '../../../../lib/auth';
import { getStats, saveStats } from '../../../../lib/db';

export async function OPTIONS(req) {
  return corsPreflight(req);
}

export async function GET(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    await ensureUserRecord(userId, { seedDefaults: true });
    const stats = await getStats(userId);
    return withCors(NextResponse.json({ stats }), req);
  } catch (error) {
    return handleRouteError('API:v1/stats:GET', error, req);
  }
}

export async function PUT(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    await ensureUserRecord(userId, { seedDefaults: false });
    const body = await readJsonBody(req);
    if (!body || typeof body !== 'object') {
      return apiError('BAD_REQUEST', 'Invalid JSON body.', 400, req);
    }

    const stats = await saveStats(userId, body);
    return withCors(NextResponse.json({ stats }), req);
  } catch (error) {
    return handleRouteError('API:v1/stats:PUT', error, req);
  }
}
