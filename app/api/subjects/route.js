import { NextResponse } from 'next/server';
import {
  requireAuth,
  ensureUserRecord,
  withCors,
  corsPreflight,
  apiError,
  handleRouteError,
  readJsonBody
} from '../../../lib/auth';
import { getSubjects, createSubject, updateSubject, deleteSubject } from '../../../lib/db';
import { FREE_MAX_SUBJECTS } from '../../../lib/defaults';

export async function OPTIONS(req) {
  return corsPreflight(req);
}

export async function GET(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    await ensureUserRecord(userId, { seedDefaults: true });
    const subjects = await getSubjects(userId);
    return withCors(NextResponse.json({ subjects }), req);
  } catch (error) {
    return handleRouteError('API:subjects:GET', error, req);
  }
}

export async function POST(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const user = await ensureUserRecord(userId, { seedDefaults: false });
    const body = await readJsonBody(req);
    if (!body?.name || typeof body.name !== 'string' || !body.name.trim()) {
      return apiError('BAD_REQUEST', 'Subject name is required.', 400, req);
    }

    const existing = await getSubjects(userId);
    const isIdempotentRetry = body.id && existing.some(s => s.id === body.id);
    if (!isIdempotentRetry && !user?.is_pro && existing.length >= FREE_MAX_SUBJECTS) {
      return apiError(
        'FREE_LIMIT_EXCEEDED',
        `Free tier is limited to ${FREE_MAX_SUBJECTS} subjects. Upgrade to StackRecall Pro for unlimited workspaces.`,
        403,
        req
      );
    }

    const created = await createSubject(userId, body);
    return withCors(NextResponse.json({ subject: created }, { status: isIdempotentRetry ? 200 : 201 }), req);
  } catch (error) {
    return handleRouteError('API:subjects:POST', error, req);
  }
}

export async function PUT(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const body = await readJsonBody(req);
    if (!body?.id) {
      return apiError('BAD_REQUEST', 'Subject id is required.', 400, req);
    }

    const updated = await updateSubject(userId, body.id, body);
    if (!updated) {
      return apiError('NOT_FOUND', 'Subject not found.', 404, req);
    }
    return withCors(NextResponse.json({ subject: updated }), req);
  } catch (error) {
    return handleRouteError('API:subjects:PUT', error, req);
  }
}

export async function DELETE(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return apiError('BAD_REQUEST', 'Subject id is required.', 400, req);
    }

    const deleted = await deleteSubject(userId, id);
    if (!deleted) {
      return apiError('NOT_FOUND', 'Subject not found.', 404, req);
    }
    return withCors(NextResponse.json({ success: true, deletedId: id }), req);
  } catch (error) {
    return handleRouteError('API:subjects:DELETE', error, req);
  }
}
