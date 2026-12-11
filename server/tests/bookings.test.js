import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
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
let otherOwner;
let customer;
let stranger;
let category;
let product;

const baseTime = Date.now();
const futureIso = (daysFromNow) => {
  const d = new Date(baseTime + daysFromNow * 24 * 60 * 60 * 1000);
  return d.toISOString();
};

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
  otherOwner = await createUser(['customer', 'owner']);
  customer = await createUser(['customer']);
  stranger = await createUser(['customer']);

  category = await Category.create({
    name: 'Cameras',
    slug: 'cameras',
    supportsHourly: true
  });

  product = await Product.create({
    owner: owner.user._id,
    title: 'Sony FX3 Cinema Camera',
    description: 'Full-frame cinema line camera with XLR handle and battery pack',
    category: category._id,
    condition: 'like_new',
    pricing: { hourly: 400, daily: 2000, weekly: 10000, currency: 'INR' },
    securityDeposit: 5000,
    location: { city: 'Hyderabad' },
    status: 'approved',
    isActive: true
  });
});

describe('rental pricing and quotes', () => {
  it('calculates daily, weekly and hourly quotes on the server', async () => {
    const start = futureIso(10);
    const end3Days = futureIso(13);
    const dailyQuote = await request(app)
      .post('/api/bookings/quote')
      .send({ productId: String(product._id), startDate: start, endDate: end3Days, unit: 'day' });

    expect(dailyQuote.status).toBe(200);
    expect(dailyQuote.body.data.pricing).toEqual({
      unit: 'day',
      units: 3,
      rate: 2000,
      subtotal: 6000,
      securityDeposit: 5000,
      serviceFee: 300,
      total: 11300,
      currency: 'INR'
    });

    const end10Days = futureIso(20);
    const weeklyQuote = await request(app)
      .post('/api/bookings/quote')
      .send({ productId: String(product._id), startDate: start, endDate: end10Days, unit: 'week' });
    expect(weeklyQuote.status).toBe(200);
    expect(weeklyQuote.body.data.pricing.units).toBe(2);
    expect(weeklyQuote.body.data.pricing.subtotal).toBe(20000);
  });

  it('rejects weekly pricing for durations under 7 days and invalid date ranges', async () => {
    const res = await request(app)
      .post('/api/bookings/quote')
      .send({ productId: String(product._id), startDate: futureIso(5), endDate: futureIso(7), unit: 'week' });
    expect(res.status).toBe(400);

    const reversed = await request(app)
      .post('/api/bookings/quote')
      .send({ productId: String(product._id), startDate: futureIso(8), endDate: futureIso(5) });
    expect(reversed.status).toBe(400);

    const past = await request(app)
      .post('/api/bookings/quote')
      .send({ productId: String(product._id), startDate: '2020-01-01T00:00:00.000Z', endDate: '2020-01-03T00:00:00.000Z' });
    expect(past.status).toBe(400);
  });
});

describe('availability and blocked dates', () => {
  it('lets owners add and remove blocked dates and exposes availability publicly', async () => {
    const addRes = await request(app)
      .post(`/api/products/${product._id}/blocked-dates`)
      .set(owner.headers)
      .send({ startDate: futureIso(15), endDate: futureIso(18), reason: 'Maintenance' });
    expect(addRes.status).toBe(201);
    expect(addRes.body.data.blockedDates).toHaveLength(1);

    const availRes = await request(app).get(`/api/products/${product._id}/availability`);
    expect(availRes.status).toBe(200);
    expect(availRes.body.data.blockedDates).toHaveLength(1);

    const blockId = addRes.body.data.blockedDates[0].id;
    const delRes = await request(app)
      .delete(`/api/products/${product._id}/blocked-dates/${blockId}`)
      .set(owner.headers);
    expect(delRes.status).toBe(200);
    expect(delRes.body.data.blockedDates).toHaveLength(0);
  });

  it('prevents non-owners from managing blocked dates and blocks bookings on blocked ranges', async () => {
    const res = await request(app)
      .post(`/api/products/${product._id}/blocked-dates`)
      .set(otherOwner.headers)
      .send({ startDate: futureIso(15), endDate: futureIso(18) });
    expect(res.status).toBe(403);

    await request(app)
      .post(`/api/products/${product._id}/blocked-dates`)
      .set(owner.headers)
      .send({ startDate: futureIso(15), endDate: futureIso(18) })
      .expect(201);

    const blockedBook = await request(app)
      .post('/api/bookings')
      .set(customer.headers)
      .send({ productId: String(product._id), startDate: futureIso(16), endDate: futureIso(17) });
    expect(blockedBook.status).toBe(409);
  });
});

describe('booking lifecycle and authorization', () => {
  it('ignores client-supplied totals and executes full request -> approve -> pay -> handover -> return', async () => {
    const createRes = await request(app)
      .post('/api/bookings')
      .set(customer.headers)
      .send({
        productId: String(product._id),
        startDate: futureIso(10),
        endDate: futureIso(12),
        unit: 'day',
        pricing: { total: 1 },
        status: 'confirmed'
      });

    expect(createRes.status).toBe(201);
    const bookingId = createRes.body.data.booking.id;
    expect(createRes.body.data.booking.status).toBe('pending');
    expect(createRes.body.data.booking.pricing.total).toBe(9200);

    expect((await request(app).get(`/api/bookings/${bookingId}`).set(stranger.headers)).status).toBe(403);
    expect((await request(app).patch(`/api/bookings/${bookingId}/approve`).set(customer.headers)).status).toBe(403);

    const approveRes = await request(app).patch(`/api/bookings/${bookingId}/approve`).set(owner.headers);
    expect(approveRes.status).toBe(200);
    expect(approveRes.body.data.booking.status).toBe('approved');

    const intentRes = await request(app)
      .post('/api/payments/intent')
      .set(customer.headers)
      .send({ bookingId });
    expect(intentRes.status).toBe(201);

    const payRes = await request(app)
      .post('/api/payments/confirm-mock')
      .set(customer.headers)
      .send({ bookingId });
    expect(payRes.status).toBe(200);
    expect(payRes.body.data.booking.status).toBe('confirmed');
    expect(payRes.body.data.booking.paymentStatus).toBe('paid');

    const handoverRes = await request(app)
      .patch(`/api/bookings/${bookingId}/handover`)
      .set(owner.headers)
      .send({ note: 'Handed over with 2 batteries' });
    expect(handoverRes.status).toBe(200);
    expect(handoverRes.body.data.booking.status).toBe('active');

    const returnRes = await request(app)
      .patch(`/api/bookings/${bookingId}/return`)
      .set(owner.headers)
      .send({ note: 'Returned in mint condition' });
    expect(returnRes.status).toBe(200);
    expect(returnRes.body.data.booking.status).toBe('completed');

    const depositRelease = await Transaction.findOne({ booking: bookingId, type: 'deposit_release' });
    expect(depositRelease.amount).toBe(5000);
  });

  it('prevents self-booking and overlapping confirmed bookings', async () => {
    const selfBook = await request(app)
      .post('/api/bookings')
      .set(owner.headers)
      .send({ productId: String(product._id), startDate: futureIso(5), endDate: futureIso(7) });
    expect(selfBook.status).toBe(400);

    const first = await request(app)
      .post('/api/bookings')
      .set(customer.headers)
      .send({ productId: String(product._id), startDate: futureIso(10), endDate: futureIso(14) });
    const firstId = first.body.data.booking.id;

    const second = await request(app)
      .post('/api/bookings')
      .set(stranger.headers)
      .send({ productId: String(product._id), startDate: futureIso(12), endDate: futureIso(16) });
    expect(second.status).toBe(201);
    const secondId = second.body.data.booking.id;

    await request(app).patch(`/api/bookings/${firstId}/approve`).set(owner.headers).expect(200);
    await request(app).post('/api/payments/intent').set(customer.headers).send({ bookingId: firstId }).expect(201);
    await request(app).post('/api/payments/confirm-mock').set(customer.headers).send({ bookingId: firstId }).expect(200);

    const approveOverlap = await request(app).patch(`/api/bookings/${secondId}/approve`).set(owner.headers);
    expect(approveOverlap.status).toBe(409);

    const thirdAttempt = await request(app)
      .post('/api/bookings')
      .set(stranger.headers)
      .send({ productId: String(product._id), startDate: futureIso(11), endDate: futureIso(13) });
    expect(thirdAttempt.status).toBe(409);

    const blockConflict = await request(app)
      .post(`/api/products/${product._id}/blocked-dates`)
      .set(owner.headers)
      .send({ startDate: futureIso(11), endDate: futureIso(13) });
    expect(blockConflict.status).toBe(409);
  });

  it('handles booking rejection and all cancellation refund tiers', async () => {
    const pendingRes = await request(app)
      .post('/api/bookings')
      .set(customer.headers)
      .send({ productId: String(product._id), startDate: futureIso(5), endDate: futureIso(7) });
    const rejected = await request(app)
      .patch(`/api/bookings/${pendingRes.body.data.booking.id}/reject`)
      .set(owner.headers)
      .send({ reason: 'Booked offline' });
    expect(rejected.status).toBe(200);
    expect(rejected.body.data.booking.status).toBe('rejected');

    const confirmPaid = async (startOffsetDays, endOffsetDays) => {
      const created = await request(app)
        .post('/api/bookings')
        .set(customer.headers)
        .send({ productId: String(product._id), startDate: futureIso(startOffsetDays), endDate: futureIso(endOffsetDays) });
      const id = created.body.data.booking.id;
      await request(app).patch(`/api/bookings/${id}/approve`).set(owner.headers).expect(200);
      await request(app).post('/api/payments/intent').set(customer.headers).send({ bookingId: id }).expect(201);
      await request(app).post('/api/payments/confirm-mock').set(customer.headers).send({ bookingId: id }).expect(200);
      return id;
    };

    const fullId = await confirmPaid(10, 12);
    const fullCancel = await request(app).patch(`/api/bookings/${fullId}/cancel`).set(customer.headers).send({ reason: 'Plans changed' });
    expect(fullCancel.status).toBe(200);
    expect(fullCancel.body.data.booking.paymentStatus).toBe('refunded');
    expect(fullCancel.body.data.booking.cancellation.refundAmount).toBe(9200);

    const midId = await confirmPaid(1.5, 3.5);
    const midCancel = await request(app).patch(`/api/bookings/${midId}/cancel`).set(customer.headers).send({});
    expect(midCancel.status).toBe(200);
    expect(midCancel.body.data.booking.paymentStatus).toBe('partially_refunded');
    expect(midCancel.body.data.booking.cancellation.refundAmount).toBe(7000);

    const lateId = await confirmPaid(0.5, 2.5);
    const lateCancel = await request(app).patch(`/api/bookings/${lateId}/cancel`).set(customer.headers).send({});
    expect(lateCancel.status).toBe(200);
    expect(lateCancel.body.data.booking.paymentStatus).toBe('partially_refunded');
    expect(lateCancel.body.data.booking.cancellation.refundAmount).toBe(5000);

    const ownerCancelId = await confirmPaid(0.5, 2.5);
    const ownerCancel = await request(app).patch(`/api/bookings/${ownerCancelId}/cancel`).set(owner.headers).send({ reason: 'Item unavailable' });
    expect(ownerCancel.status).toBe(200);
    expect(ownerCancel.body.data.booking.paymentStatus).toBe('refunded');
    expect(ownerCancel.body.data.booking.cancellation.refundAmount).toBe(9200);
  });
});
