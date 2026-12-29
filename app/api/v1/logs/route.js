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
import { getLogs, createLog } from '../../../../lib/db';

export async function OPTIONS(req) {
  return corsPreflight(req);
}

export async function GET(req) {
  try {
    const { userId, response } = await requireAuth(req);
    if (response) return response;

    await ensureUserRecord(userId, { seedDefaults: true });
    const { searchParams } = new URL(req.url);
    const limit = parseInt(searchParams.get('limit') || '100', 10);
    const since = searchParams.get('since');
    const logs = await getLogs(userId, limit, { since });

    return withCors(NextResponse.json({ logs }), req);
  } catch (error) {
    return handleRouteError('API:v1/logs:GET', error, req);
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

    const log = await createLog(userId, body);
    return withCors(NextResponse.json({ log }, { status: 201 }), req);
  } catch (error) {
    return handleRouteError('API:v1/logs:POST', error, req);
  }
}
