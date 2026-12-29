import { NextResponse } from 'next/server';
import {
  requireAuth,
  ensureUserRecord,
  withCors,
  corsPreflight,
  apiError,
  handleRouteError,
  readJsonBody
} from '../../../../../lib/auth';
import { verifyAndActivatePayment } from '../../../../../lib/payments';

export async function OPTIONS(req) {
  return corsPreflight(req);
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

    const result = await verifyAndActivatePayment(userId, body);
    return withCors(NextResponse.json(result), req);
  } catch (error) {
    if (error.status && error.code) {
      return apiError(error.code, error.message, error.status, req);
    }
    return handleRouteError('API:v1/payments/verify:POST', error, req);
  }
}
