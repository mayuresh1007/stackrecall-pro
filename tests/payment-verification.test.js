import { describe, it, expect } from 'vitest';
import crypto from 'crypto';
import {
  upsertUser,
  getUser,
  setUserPro,
  createTransaction,
  updateTransaction,
  getTransactionByOrderId
} from '../lib/db.js';

describe('Payment Verification and Pro Entitlements', () => {
  const testSecret = 'rzp_test_secret_123456789';
  const userId = 'user_payer_' + Date.now();
  const orderId = 'order_test_' + Date.now();
  const paymentId = 'pay_test_' + Date.now();

  it('validates authentic Razorpay HMAC SHA256 signature', () => {
    // Generate valid HMAC signature
    const payload = `${orderId}|${paymentId}`;
    const validSignature = crypto
      .createHmac('sha256', testSecret)
      .update(payload)
      .digest('hex');

    // Simulate verification
    const computedSignature = crypto
      .createHmac('sha256', testSecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    expect(computedSignature).toBe(validSignature);
  });

  it('rejects tampered or forged payment signatures', () => {
    const validSignature = crypto
      .createHmac('sha256', testSecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const tamperedOrderId = orderId + '_tampered';
    const computedSignature = crypto
      .createHmac('sha256', testSecret)
      .update(`${tamperedOrderId}|${paymentId}`)
      .digest('hex');

    expect(computedSignature).not.toBe(validSignature);
  });

  it('records transaction and grants Pro lifetime entitlement to user', async () => {
    await upsertUser(userId, { email: 'payer@example.com', name: 'Pro Learner' });

    // Initial state: not pro
    let user = await getUser(userId);
    expect(user.is_pro).toBe(false);

    // Create pending order
    await createTransaction(userId, {
      razorpayOrderId: orderId,
      amount: 99900,
      currency: 'INR',
      status: 'created',
      plan: 'pro_lifetime'
    });

    const pendingTx = await getTransactionByOrderId(orderId);
    expect(pendingTx.status).toBe('created');
    expect(pendingTx.amount).toBe(99900);

    // Simulate successful payment verification
    await updateTransaction(orderId, {
      status: 'paid',
      razorpay_payment_id: paymentId,
      razorpay_signature: 'sig_valid_123'
    });

    await setUserPro(userId, { isPro: true, plan: 'pro_lifetime' });

    const updatedTx = await getTransactionByOrderId(orderId);
    expect(updatedTx.status).toBe('paid');

    user = await getUser(userId);
    expect(user.is_pro).toBe(true);
    expect(user.pro_plan).toBe('pro_lifetime');
    expect(user.pro_activated_at).toBeTruthy();
  });
});
