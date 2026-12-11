import Stripe from 'stripe';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

let stripeClient = null;

export const isStripeConfigured = () =>
  env.PAYMENT_MODE === 'stripe' && Boolean(env.STRIPE_SECRET_KEY);

const getStripe = () => {
  if (!isStripeConfigured()) {
    throw new ApiError(503, 'Stripe payment provider is not configured');
  }
  if (!stripeClient) {
    stripeClient = new Stripe(env.STRIPE_SECRET_KEY);
  }
  return stripeClient;
};

export const createStripePaymentIntent = async ({ amount, currency, metadata, idempotencyKey }) => {
  const stripe = getStripe();
  return stripe.paymentIntents.create(
    {
      amount: Math.round(amount * 100),
      currency: currency.toLowerCase(),
      automatic_payment_methods: { enabled: true },
      metadata
    },
    idempotencyKey ? { idempotencyKey } : undefined
  );
};

export const retrieveStripePaymentIntent = async (paymentIntentId) => {
  const stripe = getStripe();
  return stripe.paymentIntents.retrieve(paymentIntentId);
};

export const createStripeRefund = async ({ paymentIntentId, amount, reason }) => {
  const stripe = getStripe();
  return stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: Math.round(amount * 100),
    reason: reason ? 'requested_by_customer' : undefined
  });
};

export const verifyStripeWebhookEvent = (rawBody, signature) => {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    throw new ApiError(503, 'Stripe webhook secret is not configured');
  }
  if (!signature) {
    throw ApiError.badRequest('Missing Stripe signature header');
  }
  const stripe = new Stripe(env.STRIPE_SECRET_KEY || 'sk_test_webhook_verify');
  try {
    return stripe.webhooks.constructEvent(rawBody, signature, env.STRIPE_WEBHOOK_SECRET);
  } catch {
    throw ApiError.badRequest('Invalid Stripe webhook signature');
  }
};
