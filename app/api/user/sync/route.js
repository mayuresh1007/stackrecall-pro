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
import { updateUserProfile, sanitizeUserForClient } from '../../../../lib/db';

export async function OPTIONS(req) {
  return corsPreflight(req);
}

export async function GET(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const user = await ensureUserRecord(userId, { seedDefaults: true });
    return withCors(
      NextResponse.json({
        authenticated: true,
        userId,
        user: sanitizeUserForClient(user),
        isPro: Boolean(user?.is_pro)
      }),
      req
    );
  } catch (error) {
    return handleRouteError('API:user/sync:GET', error, req);
  }
}

export async function POST(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    await ensureUserRecord(userId, { seedDefaults: false });
    const body = await readJsonBody(req);
    if (!body || typeof body !== 'object') {
      return apiError('BAD_REQUEST', 'Invalid JSON body.', 400, req);
    }

    // Strict whitelist: clients may update display name only — NEVER is_pro or pro_plan
    const user = typeof body.name === 'string' && body.name.trim()
      ? await updateUserProfile(userId, { name: body.name })
      : await ensureUserRecord(userId, { seedDefaults: false });

    return withCors(
      NextResponse.json({
        success: true,
        user: sanitizeUserForClient(user),
        isPro: Boolean(user?.is_pro)
      }),
      req
    );
  } catch (error) {
    return handleRouteError('API:user/sync:POST', error, req);
  }
}
