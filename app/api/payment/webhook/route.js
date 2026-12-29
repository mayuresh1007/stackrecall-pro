import { NextResponse } from 'next/server';
import { updateTransaction, setUserPro, getTransactionByOrderId } from '../../../../lib/db';
import { hasWebhookSecret, verifyHmacSha256 } from '../../../../lib/payments';

const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

export async function POST(req) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get('x-razorpay-signature');
    const isProd = process.env.NODE_ENV === 'production';

    // Fail closed in production if webhook secret is not configured
    if (!hasWebhookSecret()) {
      if (isProd) {
        return NextResponse.json(
          { error: 'WEBHOOK_NOT_CONFIGURED', message: 'Razorpay webhook secret is not configured.' },
          { status: 503 }
        );
      }
      return NextResponse.json(
        { error: 'WEBHOOK_SECRET_MISSING', message: 'Set RAZORPAY_WEBHOOK_SECRET to verify webhooks.' },
        { status: 400 }
      );
    }

    if (!verifyHmacSha256(rawBody, signature, webhookSecret)) {
      console.warn('[Webhook] Invalid Razorpay webhook signature');
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 });
    }

    const event = JSON.parse(rawBody);
    const { event: eventName, payload } = event;

    if (eventName === 'payment.captured' || eventName === 'order.paid') {
      const payment = payload?.payment?.entity;
      const orderId = payment?.order_id;
      const paymentId = payment?.id;

      if (orderId) {
        const tx = await getTransactionByOrderId(orderId);
        if (tx && tx.user_id) {
          await updateTransaction(orderId, {
            status: 'paid',
            razorpay_payment_id: paymentId
          });
          await setUserPro(tx.user_id, { isPro: true, plan: tx.plan || 'pro_lifetime' });
        }
      }
    }

    return NextResponse.json({ received: true });
  } catch (error) {
    console.error('[API:payment/webhook] Error:', error);
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 });
  }
}
