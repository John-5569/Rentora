import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import Stripe from 'stripe';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { env } from '../src/config/env.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Category } from '../src/models/Category.js';
import { Product } from '../src/models/Product.js';
import { Booking } from '../src/models/Booking.js';
import { Payment } from '../src/models/Payment.js';
import { Transaction } from '../src/models/Transaction.js';
import { User } from '../src/models/User.js';
import { createUser } from './helpers.js';

let mongo;
let app;
let admin;
let owner;
let customer;
let otherCustomer;
let product;

const baseTime = Date.now();
const futureIso = (daysFromNow) => new Date(baseTime + daysFromNow * 24 * 60 * 60 * 1000).toISOString();

beforeAll(async () => {
  if (process.env.TEST_MONGODB_URI) {
    await connectDatabase(process.env.TEST_MONGODB_URI);
  } else {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri());
  }
  await Promise.all([User.init(), Category.init(), Product.init(), Booking.init(), Payment.init(), Transaction.init()]);
  app = createApp();
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Category.deleteMany({}),
    Product.deleteMany({}),
    Booking.deleteMany({}),
    Payment.deleteMany({}),
    Transaction.deleteMany({})
  ]);
  admin = await createUser(['admin']);
  owner = await createUser(['customer', 'owner']);
  customer = await createUser(['customer']);
  otherCustomer = await createUser(['customer']);

  const category = await Category.create({ name: 'Power Tools', slug: 'power-tools' });
  product = await Product.create({
    owner: owner.user._id,
    title: 'Bosch Rotary Hammer Drill',
    description: 'Heavy-duty rotary hammer drill with concrete bits',
    category: category._id,
    pricing: { daily: 1000, currency: 'INR' },
    securityDeposit: 2000,
    location: { city: 'Vijayawada' },
    status: 'approved',
    isActive: true
  });
});

const makeApprovedBooking = async (cust, startDays, endDays) => {
  const res = await request(app)
    .post('/api/bookings')
    .set(cust.headers)
    .send({ productId: String(product._id), startDate: futureIso(startDays), endDate: futureIso(endDays) });
  expect(res.status).toBe(201);
  const bookingId = res.body.data.booking.id;
  await request(app).patch(`/api/bookings/${bookingId}/approve`).set(owner.headers).expect(200);
  return bookingId;
};

describe('payments and concurrency', () => {
  it('prevents concurrent double-booking when two customers confirm overlapping bookings simultaneously', async () => {
    const b1 = await makeApprovedBooking(customer, 10, 13);
    const b2 = await makeApprovedBooking(otherCustomer, 11, 14);

    await request(app).post('/api/payments/intent').set(customer.headers).send({ bookingId: b1 }).expect(201);
    await request(app).post('/api/payments/intent').set(otherCustomer.headers).send({ bookingId: b2 }).expect(201);

    const [res1, res2] = await Promise.all([
      request(app).post('/api/payments/confirm-mock').set(customer.headers).send({ bookingId: b1 }),
      request(app).post('/api/payments/confirm-mock').set(otherCustomer.headers).send({ bookingId: b2 })
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);
  });

  it('verifies Stripe webhook signatures and processes events idempotently', async () => {
    const prevSecret = env.STRIPE_WEBHOOK_SECRET;
    env.STRIPE_WEBHOOK_SECRET = 'whsec_test_secret_value_123';

    try {
      const bookingId = await makeApprovedBooking(customer, 20, 22);
      const intentRes = await request(app).post('/api/payments/intent').set(customer.headers).send({ bookingId });
      const payment = await Payment.findById(intentRes.body.data.payment.id);
      payment.provider = 'stripe';
      payment.providerPaymentId = 'pi_test_webhook_123';
      await payment.save();

      const payload = JSON.stringify({
        id: 'evt_test_1',
        type: 'payment_intent.succeeded',
        data: { object: { id: 'pi_test_webhook_123' } }
      });

      const invalid = await request(app)
        .post('/api/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('stripe-signature', 't=123,v1=badsignature')
        .send(payload);
      expect(invalid.status).toBe(400);

      const header = Stripe.webhooks.generateTestHeaderString({
        payload,
        secret: env.STRIPE_WEBHOOK_SECRET
      });

      const first = await request(app)
        .post('/api/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('stripe-signature', header)
        .send(payload);
      expect(first.status).toBe(200);

      const second = await request(app)
        .post('/api/payments/webhook')
        .set('Content-Type', 'application/json')
        .set('stripe-signature', header)
        .send(payload);
      expect(second.status).toBe(200);

      const updatedBooking = await Booking.findById(bookingId);
      expect(updatedBooking.status).toBe('confirmed');
      expect(updatedBooking.paymentStatus).toBe('paid');
      expect(await Transaction.countDocuments({ booking: bookingId, type: 'owner_earning' })).toBe(1);
    } finally {
      env.STRIPE_WEBHOOK_SECRET = prevSecret;
    }
  });

  it('supports customer payment history and admin refunds', async () => {
    const bookingId = await makeApprovedBooking(customer, 15, 17);
    const intent = await request(app).post('/api/payments/intent').set(customer.headers).send({ bookingId });
    const paymentId = intent.body.data.payment.id;
    await request(app).post('/api/payments/confirm-mock').set(customer.headers).send({ paymentId }).expect(200);

    const history = await request(app).get('/api/payments/mine').set(customer.headers);
    expect(history.status).toBe(200);
    expect(history.body.data.payments).toHaveLength(1);

    const denied = await request(app).post(`/api/payments/${paymentId}/refund`).set(customer.headers).send({ amount: 500 });
    expect(denied.status).toBe(403);

    const refund = await request(app)
      .post(`/api/payments/${paymentId}/refund`)
      .set(admin.headers)
      .send({ amount: 1000, reason: 'Partial goodwill refund' });
    expect(refund.status).toBe(200);
    expect(refund.body.data.payment.status).toBe('partially_refunded');
  });

  it('refuses to confirm payment for a booking that was already cancelled', async () => {
    const bookingId = await makeApprovedBooking(customer, 25, 27);
    await request(app).post('/api/payments/intent').set(customer.headers).send({ bookingId }).expect(201);
    await request(app).patch(`/api/bookings/${bookingId}/cancel`).set(customer.headers).send({}).expect(200);

    const lateConfirm = await request(app)
      .post('/api/payments/confirm-mock')
      .set(customer.headers)
      .send({ bookingId });
    expect(lateConfirm.status).toBe(409);

    const booking = await Booking.findById(bookingId);
    expect(booking.status).toBe('cancelled');
    expect(booking.paymentStatus).toBe('unpaid');
  });
});
