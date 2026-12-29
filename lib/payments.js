/**
 * Shared Payment Security & Verification Helpers (Razorpay).
 *
 * Security invariants:
 * - Signature verification ALWAYS uses crypto.timingSafeEqual.
 * - Simulated orders are strictly forbidden in production OR when real keys exist.
 * - Payment verification checks tx.user_id === authenticated userId (prevents claiming
 *   another user's order) and uses the DB-stored tx.plan (never trusting client body.plan).
 * - Webhook verification fails closed in production when RAZORPAY_WEBHOOK_SECRET is missing.
 */

import crypto from 'crypto';
import Razorpay from 'razorpay';
import { currentUser } from '@clerk/nextjs/server';
import {
  createTransaction,
  getTransactionByOrderId,
  updateTransaction,
  setUserPro,
  createLog
} from './db';

const keyId = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;
const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

export function hasRazorpayKeys() {
  return Boolean(keyId && keySecret && !keyId.includes('your_') && !keySecret.includes('your_'));
}

export function hasWebhookSecret() {
  return Boolean(webhookSecret && !webhookSecret.includes('your_'));
}

export function verifyHmacSha256(payload, signature, secret) {
  if (!payload || !signature || !secret) return false;
  try {
    const expected = crypto
      .createHmac('sha256', secret)
      .update(payload)
      .digest('hex');
    const a = Buffer.from(expected, 'utf8');
    const b = Buffer.from(String(signature), 'utf8');
    if (a.length !== b.length) return false;
    return crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

export async function createPaymentOrder(userId, rawPlan = 'pro_lifetime') {
  const plan = rawPlan === 'pro_annual' ? 'pro_annual' : 'pro_lifetime';
  const amount = plan === 'pro_annual' ? 49900 : 99900;
  const currency = 'INR';
  const isProd = process.env.NODE_ENV === 'production';
  const realKeys = hasRazorpayKeys();

  if (!realKeys && isProd) {
    const err = new Error('Payment gateway is not configured in production.');
    err.code = 'PAYMENTS_NOT_CONFIGURED';
    err.status = 503;
    throw err;
  }

  let orderId;
  if (realKeys) {
    const razorpay = new Razorpay({ key_id: keyId, key_secret: keySecret });
    const receipt = `rcpt_${userId.substring(0, 8)}_${Date.now()}`;
    const order = await razorpay.orders.create({
      amount,
      currency,
      receipt,
      notes: { userId, plan }
    });
    orderId = order.id;
  } else {
    orderId = `order_sim_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  }

  await createTransaction(userId, {
    razorpayOrderId: orderId,
    amount,
    currency,
    status: 'created',
    plan
  });

  let clerkUser = null;
  try {
    clerkUser = await currentUser();
  } catch (_) {}

  return {
    orderId,
    amount,
    currency,
    keyId: realKeys ? keyId : 'rzp_test_simulated',
    plan,
    isSimulated: !realKeys,
    prefill: {
      name: clerkUser ? `${clerkUser.firstName || ''} ${clerkUser.lastName || ''}`.trim() : '',
      email: clerkUser?.emailAddresses?.[0]?.emailAddress || ''
    }
  };
}

export async function verifyAndActivatePayment(userId, body = {}) {
  const {
    razorpay_order_id: orderId,
    razorpay_payment_id: paymentId,
    razorpay_signature: signature
  } = body;

  if (!orderId || typeof orderId !== 'string') {
    const err = new Error('Order ID is required.');
    err.code = 'BAD_REQUEST';
    err.status = 400;
    throw err;
  }

  const tx = await getTransactionByOrderId(orderId);
  if (!tx) {
    const err = new Error('Order not found.');
    err.code = 'ORDER_NOT_FOUND';
    err.status = 404;
    throw err;
  }

  // Ownership check: prevent claiming another user's payment order
  if (tx.user_id !== userId) {
    const err = new Error('Forbidden: order does not belong to this account.');
    err.code = 'FORBIDDEN';
    err.status = 403;
    throw err;
  }

  const isProd = process.env.NODE_ENV === 'production';
  const realKeys = hasRazorpayKeys();
  const isSimulatedOrder = orderId.startsWith('order_sim_');

  if (isSimulatedOrder && (isProd || realKeys)) {
    const err = new Error('Simulated orders are disabled in production.');
    err.code = 'INVALID_ORDER';
    err.status = 400;
    throw err;
  }

  if (realKeys) {
    if (!paymentId || !signature) {
      const err = new Error('Payment verification details are incomplete.');
      err.code = 'BAD_REQUEST';
      err.status = 400;
      throw err;
    }

    const valid = verifyHmacSha256(`${orderId}|${paymentId}`, signature, keySecret);
    if (!valid) {
      await updateTransaction(orderId, {
        status: 'failed',
        razorpay_payment_id: paymentId
      });
      const err = new Error('Payment verification failed: Invalid signature.');
      err.code = 'INVALID_SIGNATURE';
      err.status = 400;
      throw err;
    }
  } else if (isProd) {
    const err = new Error('Payment gateway is not configured in production.');
    err.code = 'PAYMENTS_NOT_CONFIGURED';
    err.status = 503;
    throw err;
  }

  const plan = tx.plan === 'pro_annual' ? 'pro_annual' : 'pro_lifetime';
  const finalPaymentId = paymentId || `pay_sim_${Date.now()}`;

  // Idempotent if already marked paid
  if (tx.status !== 'paid') {
    await updateTransaction(orderId, {
      status: 'paid',
      razorpay_payment_id: finalPaymentId,
      razorpay_signature: signature || 'simulated_dev_sig'
    });

    await createLog(userId, {
      type: 'PRO_ACTIVATED',
      title: '👑 Upgraded to StackRecall Pro',
      details: `Unlocked unlimited subjects, unlimited concepts, and cloud sync (${plan === 'pro_annual' ? 'Annual Plan' : 'Lifetime Founder Pass'}).`,
      badge: '👑 Pro'
    });
  }

  const user = await setUserPro(userId, { isPro: true, plan });
  return {
    success: true,
    isPro: true,
    plan,
    user: {
      id: user.id,
      email: user.email || '',
      name: user.name || '',
      isPro: Boolean(user.is_pro),
      is_pro: Boolean(user.is_pro),
      proPlan: user.pro_plan || null,
      proActivatedAt: user.pro_activated_at || null
    }
  };
}
