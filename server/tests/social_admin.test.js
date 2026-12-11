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
import { Review } from '../src/models/Review.js';
import { Wishlist } from '../src/models/Wishlist.js';
import { Notification } from '../src/models/Notification.js';
import { Conversation } from '../src/models/Conversation.js';
import { Message } from '../src/models/Message.js';
import { Dispute } from '../src/models/Dispute.js';
import { Report } from '../src/models/Report.js';
import { SavedSearch } from '../src/models/SavedSearch.js';
import { User } from '../src/models/User.js';
import { createUser } from './helpers.js';

let mongo;
let app;
let admin;
let owner;
let customer;
let outsider;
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
  await Promise.all([
    User.init(),
    Category.init(),
    Product.init(),
    Booking.init(),
    Payment.init(),
    Transaction.init(),
    Review.init(),
    Wishlist.init(),
    Notification.init(),
    Conversation.init(),
    Message.init(),
    Dispute.init(),
    Report.init(),
    SavedSearch.init()
  ]);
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
    Transaction.deleteMany({}),
    Review.deleteMany({}),
    Wishlist.deleteMany({}),
    Notification.deleteMany({}),
    Conversation.deleteMany({}),
    Message.deleteMany({}),
    Dispute.deleteMany({}),
    Report.deleteMany({}),
    SavedSearch.deleteMany({})
  ]);
  admin = await createUser(['admin']);
  owner = await createUser(['customer', 'owner']);
  customer = await createUser(['customer']);
  outsider = await createUser(['customer']);

  const category = await Category.create({ name: 'Musical Instruments', slug: 'musical-instruments' });
  product = await Product.create({
    owner: owner.user._id,
    title: 'Fender Stratocaster Electric Guitar',
    description: 'Player series electric guitar with gig bag and tuner',
    category: category._id,
    pricing: { daily: 800, currency: 'INR' },
    securityDeposit: 2000,
    location: { city: 'Bengaluru' },
    status: 'approved',
    isActive: true
  });
});

const completeBooking = async () => {
  const created = await request(app)
    .post('/api/bookings')
    .set(customer.headers)
    .send({ productId: String(product._id), startDate: futureIso(5), endDate: futureIso(7) });
  const bookingId = created.body.data.booking.id;
  await request(app).patch(`/api/bookings/${bookingId}/approve`).set(owner.headers).expect(200);
  await request(app).post('/api/payments/intent').set(customer.headers).send({ bookingId }).expect(201);
  await request(app).post('/api/payments/confirm-mock').set(customer.headers).send({ bookingId }).expect(200);
  await request(app).patch(`/api/bookings/${bookingId}/handover`).set(owner.headers).send({}).expect(200);
  await request(app).patch(`/api/bookings/${bookingId}/return`).set(owner.headers).send({}).expect(200);
  return bookingId;
};

describe('reviews, wishlist, messaging, and notifications', () => {
  it('allows reviewing only a completed booking once and updates product rating', async () => {
    const pendingRes = await request(app)
      .post('/api/bookings')
      .set(customer.headers)
      .send({ productId: String(product._id), startDate: futureIso(15), endDate: futureIso(17) });

    const tooEarly = await request(app)
      .post('/api/reviews')
      .set(customer.headers)
      .send({ bookingId: pendingRes.body.data.booking.id, rating: 5 });
    expect(tooEarly.status).toBe(400);

    const completedId = await completeBooking();
    const reviewRes = await request(app)
      .post('/api/reviews')
      .set(customer.headers)
      .send({ bookingId: completedId, rating: 5, comment: 'Played wonderfully!' });
    expect(reviewRes.status).toBe(201);

    const duplicate = await request(app)
      .post('/api/reviews')
      .set(customer.headers)
      .send({ bookingId: completedId, rating: 4 });
    expect(duplicate.status).toBe(409);

    const productRes = await request(app).get(`/api/products/${product._id}`);
    expect(productRes.body.data.product.ratingAverage).toBe(5);
    expect(productRes.body.data.product.ratingCount).toBe(1);
    expect(productRes.body.data.product.ownerRating.average).toBe(5);
  });

  it('manages wishlist, saved searches, messaging, and notifications securely', async () => {
    await request(app).post(`/api/wishlist/${product._id}`).set(customer.headers).expect(201);
    const listWish = await request(app).get('/api/wishlist').set(customer.headers);
    expect(listWish.body.data.products).toHaveLength(1);
    await request(app).delete(`/api/wishlist/${product._id}`).set(customer.headers).expect(200);

    const saved = await request(app)
      .post('/api/saved-searches')
      .set(customer.headers)
      .send({ name: 'Bengaluru Guitars', filters: { city: 'Bengaluru' } });
    expect(saved.status).toBe(201);

    const conv = await request(app)
      .post('/api/messages/conversations')
      .set(customer.headers)
      .send({ recipientId: String(owner.user._id), productId: String(product._id), initialMessage: 'Is an amp included?' });
    expect(conv.status).toBe(201);
    const convId = conv.body.data.conversation.id;

    expect((await request(app).get(`/api/messages/conversations/${convId}`).set(outsider.headers)).status).toBe(403);

    const reply = await request(app)
      .post(`/api/messages/conversations/${convId}`)
      .set(owner.headers)
      .send({ body: 'Yes, a small practice amp is included.' });
    expect(reply.status).toBe(201);

    for (let i = 1; i <= 15; i += 1) {
      await request(app)
        .post(`/api/messages/conversations/${convId}`)
        .set(customer.headers)
        .send({ body: `Follow-up ${i}` })
        .expect(201);
    }

    const thread = await request(app).get(`/api/messages/conversations/${convId}`).set(owner.headers);
    expect(thread.status).toBe(200);
    expect(thread.body.data.messages.length).toBe(17);
    expect(thread.body.data.messages[thread.body.data.messages.length - 1].body).toBe('Follow-up 15');

    const notifs = await request(app).get('/api/notifications').set(customer.headers);
    expect(notifs.body.data.notifications.length).toBeGreaterThan(0);
    await request(app).patch('/api/notifications/read-all').set(customer.headers).expect(200);
  });
});

describe('dashboards, disputes, reports, and admin moderation', () => {
  it('computes customer, owner, and admin analytics from real database records', async () => {
    await completeBooking();

    const custDash = await request(app).get('/api/dashboard/customer').set(customer.headers);
    expect(custDash.status).toBe(200);
    expect(custDash.body.data.stats.completedRentals).toBe(1);
    expect(custDash.body.data.stats.totalSpent).toBe(3680);

    const ownerDash = await request(app).get('/api/dashboard/owner').set(owner.headers);
    expect(ownerDash.status).toBe(200);
    expect(ownerDash.body.data.stats.totalEarnings).toBe(1600);
    expect(ownerDash.body.data.stats.completedRentals).toBe(1);

    const adminStats = await request(app).get('/api/admin/stats').set(admin.headers);
    expect(adminStats.status).toBe(200);
    expect(adminStats.body.data.revenue.platformRevenue).toBe(80);
    expect(adminStats.body.data.bookings.completed).toBe(1);
  });

  it('handles disputes, listing reports, owner verification, and account suspension', async () => {
    const bookingId = await completeBooking();

    const outsiderDispute = await request(app)
      .post('/api/disputes')
      .set(outsider.headers)
      .send({ bookingId, reason: 'damage', description: 'Outsider attempting dispute' });
    expect(outsiderDispute.status).toBe(403);

    const disputeRes = await request(app)
      .post('/api/disputes')
      .set(customer.headers)
      .send({ bookingId, reason: 'not_as_described', description: 'Cable was missing from the gig bag.' });
    expect(disputeRes.status).toBe(201);
    const disputeId = disputeRes.body.data.dispute.id;

    const resolveRes = await request(app)
      .patch(`/api/admin/disputes/${disputeId}`)
      .set(admin.headers)
      .send({ status: 'resolved', resolution: 'Partial refund issued', refundAmount: 400 });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.data.dispute.status).toBe('resolved');

    const reportRes = await request(app)
      .post(`/api/products/${product._id}/report`)
      .set(outsider.headers)
      .send({ reason: 'misleading', description: 'Incorrect model year listed in title.' });
    expect(reportRes.status).toBe(201);

    const duplicateReport = await request(app)
      .post(`/api/products/${product._id}/report`)
      .set(outsider.headers)
      .send({ reason: 'spam', description: 'Duplicate report while open.' });
    expect(duplicateReport.status).toBe(409);

    const reviewReport = await request(app)
      .patch(`/api/admin/reports/${reportRes.body.data.report.id}`)
      .set(admin.headers)
      .send({ status: 'action_taken', resolutionNote: 'Suspended for review', suspendProduct: true });
    expect(reviewReport.status).toBe(200);
    expect((await Product.findById(product._id)).status).toBe('suspended');

    const verifyOwner = await request(app)
      .patch(`/api/admin/users/${owner.user._id}/verify-owner`)
      .set(admin.headers)
      .send({ verified: true });
    expect(verifyOwner.status).toBe(200);
    expect(verifyOwner.body.data.user.ownerVerified).toBe(true);

    const suspendUser = await request(app)
      .patch(`/api/admin/users/${outsider.user._id}/status`)
      .set(admin.headers)
      .send({ status: 'suspended', reason: 'Abusive reports' });
    expect(suspendUser.status).toBe(200);
    expect((await request(app).get('/api/auth/me').set(outsider.headers)).status).toBe(403);
  });
});
