import { NextResponse } from 'next/server';
import {
  requireAuth,
  withCors,
  corsPreflight,
  apiError,
  handleRouteError,
  readJsonBody
} from '../../../../../lib/auth';
import { getSubjectById, updateSubject, deleteSubject } from '../../../../../lib/db';

export async function OPTIONS(req) {
  return corsPreflight(req);
}

export async function GET(req, context) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    const { id } = await context.params;
    const subject = await getSubjectById(userId, id);
    if (!subject) {
      return apiError('NOT_FOUND', 'Subject not found.', 404, req);
    }
    return withCors(NextResponse.json({ subject }), req);
  } catch (error) {
    return handleRouteError('API:v1/subjects/[id]:GET', error, req);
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

    const updated = await updateSubject(userId, id, body);
    if (!updated) {
      return apiError('NOT_FOUND', 'Subject not found.', 404, req);
    }
    return withCors(NextResponse.json({ subject: updated }), req);
  } catch (error) {
    return handleRouteError('API:v1/subjects/[id]:UPDATE', error, req);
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
    const deleted = await deleteSubject(userId, id);
    if (!deleted) {
      return apiError('NOT_FOUND', 'Subject not found.', 404, req);
    }
    return withCors(NextResponse.json({ success: true, deletedId: id }), req);
  } catch (error) {
    return handleRouteError('API:v1/subjects/[id]:DELETE', error, req);
  }
}
