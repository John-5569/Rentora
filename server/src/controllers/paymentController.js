import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import * as paymentService from '../services/paymentService.js';

export const getConfig = asyncHandler(async (req, res) => {
  sendSuccess(res, paymentService.getPaymentConfig());
});

export const createIntent = asyncHandler(async (req, res) => {
  const result = await paymentService.createPaymentIntent(req.user, req.body);
  sendSuccess(res, result, 'Payment intent created', 201);
});

export const confirmMock = asyncHandler(async (req, res) => {
  const result = await paymentService.confirmMockPayment(req.user, req.body);
  sendSuccess(res, result, 'Mock payment confirmed');
});

export const webhook = asyncHandler(async (req, res) => {
  const signature = req.headers['stripe-signature'];
  const rawBody = req.rawBody || Buffer.from(JSON.stringify(req.body || {}));
  const result = await paymentService.handleStripeWebhook(rawBody, signature);
  sendSuccess(res, result, 'Webhook processed');
});

export const refund = asyncHandler(async (req, res) => {
  const payment = await paymentService.refundPaymentById(req.user, req.params.id, req.body);
  sendSuccess(res, { payment }, 'Refund processed');
});

export const listMine = asyncHandler(async (req, res) => {
  const { items, pagination } = await paymentService.listCustomerPayments(req.user, req.query);
  sendSuccess(res, { payments: items }, 'Payments retrieved', 200, pagination);
});
