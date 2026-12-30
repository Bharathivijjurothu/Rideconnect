import Razorpay from 'razorpay';
import crypto from 'crypto';
import { env } from '../config/env.js';

let razorpayInstance = null;

function getRazorpay() {
  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) return null;
  if (!razorpayInstance) {
    razorpayInstance = new Razorpay({
      key_id: env.RAZORPAY_KEY_ID,
      key_secret: env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpayInstance;
}

export async function createPaymentOrder({ amountInr, receipt, notes = {} }) {
  const rp = getRazorpay();
  const amountPaise = Math.round(Number(amountInr) * 100);

  if (rp) {
    const order = await rp.orders.create({
      amount: amountPaise,
      currency: 'INR',
      receipt,
      notes,
    });
    return {
      provider: 'razorpay',
      keyId: env.RAZORPAY_KEY_ID,
      orderId: order.id,
      amount: amountInr,
      amountPaise: order.amount,
      currency: order.currency,
    };
  }

  // Transparent sandbox/demo fallback when Razorpay API keys are not configured
  const demoOrderId = `order_demo_${Date.now()}_${crypto.randomBytes(4).toString('hex')}`;
  return {
    provider: 'demo_sandbox',
    keyId: 'demo_sandbox',
    orderId: demoOrderId,
    amount: amountInr,
    amountPaise,
    currency: 'INR',
    isDemoMode: true,
  };
}

export function verifyPaymentSignature({ provider, orderId, paymentId, signature }) {
  if (provider === 'demo_sandbox') {
    return Boolean(orderId && paymentId);
  }
  if (!env.RAZORPAY_KEY_SECRET) return false;
  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');
  return expected === signature;
}
