import { NextResponse } from 'next/server';
import { clerkClient } from '@clerk/nextjs/server';
import {
  requireAuth,
  ensureUserRecord,
  withCors,
  corsPreflight,
  apiError,
  handleRouteError,
  readJsonBody
} from '../../../../lib/auth';
import {
  updateUserProfile,
  deleteUserAccount,
  sanitizeUserForClient
} from '../../../../lib/db';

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
    return handleRouteError('API:v1/me:GET', error, req);
  }
}

export async function PATCH(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    await ensureUserRecord(userId, { seedDefaults: false });
    const body = await readJsonBody(req);
    if (!body || typeof body !== 'object') {
      return apiError('BAD_REQUEST', 'Invalid JSON body.', 400, req);
    }

    // Strict whitelist: only non-privileged profile fields (NEVER is_pro / pro_plan)
    if (typeof body.name !== 'string' || !body.name.trim()) {
      return apiError('BAD_REQUEST', 'A valid name is required.', 400, req);
    }

    const updated = await updateUserProfile(userId, { name: body.name });
    return withCors(
      NextResponse.json({
        success: true,
        user: sanitizeUserForClient(updated),
        isPro: Boolean(updated?.is_pro)
      }),
      req
    );
  } catch (error) {
    return handleRouteError('API:v1/me:PATCH', error, req);
  }
}

/**
 * Permanently delete the signed-in user's account and all associated data.
 * Required for Apple App Store and Google Play Store compliance.
 */
export async function DELETE(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    await deleteUserAccount(userId);

    let clerkDeleted = false;
    try {
      const client = await clerkClient();
      await client.users.deleteUser(userId);
      clerkDeleted = true;
    } catch (err) {
      console.warn('[API:v1/me:DELETE] Clerk account removal warning:', err.message);
    }

    return withCors(
      NextResponse.json({
        success: true,
        deletedUserId: userId,
        clerkDeleted
      }),
      req
    );
  } catch (error) {
    return handleRouteError('API:v1/me:DELETE', error, req);
  }
}
