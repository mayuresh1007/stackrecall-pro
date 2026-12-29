import { NextResponse } from 'next/server';
import {
  requireAuth,
  withCors,
  corsPreflight,
  apiError,
  handleRouteError,
  readJsonBody
} from '../../../../../lib/auth';
import { getCardById, updateCard, deleteCard } from '../../../../../lib/db';

export async function OPTIONS(req) {
  return corsPreflight(req);
}

export async function GET(req, context) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const { id } = await context.params;
    const card = await getCardById(userId, id);
    if (!card) {
      return apiError('NOT_FOUND', 'Card not found.', 404, req);
    }
    return withCors(NextResponse.json({ card }), req);
  } catch (error) {
    return handleRouteError('API:v1/cards/[id]:GET', error, req);
  }
}

async function handleUpdate(req, context) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const { id } = await context.params;
    const body = await readJsonBody(req);
    if (!body || typeof body !== 'object') {
      return apiError('BAD_REQUEST', 'Invalid JSON body.', 400, req);
    }

    const updated = await updateCard(userId, id, body);
    if (!updated) {
      return apiError('NOT_FOUND', 'Card not found.', 404, req);
    }
    return withCors(NextResponse.json({ card: updated }), req);
  } catch (error) {
    return handleRouteError('API:v1/cards/[id]:UPDATE', error, req);
  }
}

export async function PUT(req, context) {
  return handleUpdate(req, context);
}

export async function PATCH(req, context) {
  return handleUpdate(req, context);
}

export async function DELETE(req, context) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const { id } = await context.params;
    const deleted = await deleteCard(userId, id);
    if (!deleted) {
      return apiError('NOT_FOUND', 'Card not found.', 404, req);
    }
    return withCors(NextResponse.json({ success: true, deletedId: id }), req);
  } catch (error) {
    return handleRouteError('API:v1/cards/[id]:DELETE', error, req);
  }
}
