import { NextResponse } from 'next/server';
import { getDbMode } from '../../../lib/db';
import { isClerkConfigured } from '../../../lib/auth';
import { hasRazorpayKeys, hasWebhookSecret } from '../../../lib/payments';

export async function GET() {
  const clerkConfigured = isClerkConfigured();
  const dbMode = getDbMode();
  const razorpayConfigured = hasRazorpayKeys();
  const webhookConfigured = hasWebhookSecret();

  const healthy =
    process.env.NODE_ENV !== 'production' ||
    (clerkConfigured && dbMode === 'supabase_postgres');

  return NextResponse.json(
    {
      status: healthy ? 'ok' : 'degraded',
      version: '1.1.0',
      apiVersion: 'v1',
      app: 'StackRecall Pro',
      environment: process.env.NODE_ENV || 'development',
      services: {
        clerkAuth: clerkConfigured ? 'configured' : 'missing_keys',
        database: dbMode,
        razorpay: razorpayConfigured ? 'configured' : 'simulation_mode',
        razorpayWebhook: webhookConfigured ? 'configured' : 'missing_secret'
      },
      mobileReady: {
        bearerJwtAuth: clerkConfigured,
        deltaSyncEndpoint: '/api/v1/sync',
        accountDeletionEndpoint: '/api/v1/me'
      },
      timestamp: new Date().toISOString()
    },
    { status: healthy ? 200 : 503 }
  );
}
