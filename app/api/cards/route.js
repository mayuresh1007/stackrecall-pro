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
import { getCards, createCard, updateCard, deleteCard, saveCards } from '../../../lib/db';
import { FREE_MAX_CARDS } from '../../../lib/defaults';

export async function OPTIONS(req) {
  return corsPreflight(req);
}

export async function GET(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    await ensureUserRecord(userId, { seedDefaults: true });
    const { searchParams } = new URL(req.url);
    const subjectId = searchParams.get('subjectId');
    const cards = await getCards(userId, subjectId);
    return withCors(NextResponse.json({ cards }), req);
  } catch (error) {
    return handleRouteError('API:cards:GET', error, req);
  }
}

export async function POST(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const user = await ensureUserRecord(userId, { seedDefaults: false });
    const body = await readJsonBody(req);
    if (!body?.concept || typeof body.concept !== 'string' || !body.concept.trim()) {
      return apiError('BAD_REQUEST', 'Concept title is required.', 400, req);
    }

    const existing = await getCards(userId);
    const isIdempotentRetry = body.id && existing.some(c => c.id === body.id);
    if (!isIdempotentRetry && !user?.is_pro && existing.length >= FREE_MAX_CARDS) {
      return apiError(
        'FREE_LIMIT_EXCEEDED',
        `Free tier is limited to ${FREE_MAX_CARDS} concepts in the permanent stack. Upgrade to Pro for unlimited memory capacity.`,
        403,
        req
      );
    }

    const card = await createCard(userId, body);
    return withCors(NextResponse.json({ card }, { status: isIdempotentRetry ? 200 : 201 }), req);
  } catch (error) {
    return handleRouteError('API:cards:POST', error, req);
  }
}

export async function PUT(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const user = await ensureUserRecord(userId, { seedDefaults: false });
    const body = await readJsonBody(req);
    if (!body || typeof body !== 'object') {
      return apiError('BAD_REQUEST', 'Invalid JSON body.', 400, req);
    }

    if (Array.isArray(body.cards)) {
      const existing = await getCards(userId);
      const existingIds = new Set(existing.map(c => c.id));
      const newCount = body.cards.filter(c => !c?.id || !existingIds.has(c.id)).length;
      if (!user?.is_pro && existing.length + newCount > FREE_MAX_CARDS) {
        return apiError(
          'FREE_LIMIT_EXCEEDED',
          `Free tier is limited to ${FREE_MAX_CARDS} concepts.`,
          403,
          req
        );
      }
      const saved = await saveCards(userId, body.cards);
      return withCors(NextResponse.json({ success: true, count: saved.length }), req);
    }

    if (!body.id) {
      return apiError('BAD_REQUEST', 'Card id is required.', 400, req);
    }

    const updated = await updateCard(userId, body.id, body);
    if (!updated) {
      return apiError('NOT_FOUND', 'Card not found.', 404, req);
    }
    return withCors(NextResponse.json({ card: updated }), req);
  } catch (error) {
    return handleRouteError('API:cards:PUT', error, req);
  }
}

export async function DELETE(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return apiError('BAD_REQUEST', 'Card id is required.', 400, req);
    }

    const deleted = await deleteCard(userId, id);
    if (!deleted) {
      return apiError('NOT_FOUND', 'Card not found.', 404, req);
    }
    return withCors(NextResponse.json({ success: true, deletedId: id }), req);
  } catch (error) {
    return handleRouteError('API:cards:DELETE', error, req);
  }
}
