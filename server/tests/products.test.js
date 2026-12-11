import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { Category } from '../src/models/Category.js';
import { Product } from '../src/models/Product.js';
import { Booking } from '../src/models/Booking.js';
import { Notification } from '../src/models/Notification.js';
import { User } from '../src/models/User.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { createUser } from './helpers.js';

let mongo;
let app;
let admin;
let owner;
let otherOwner;
let customer;
let cameras;
let cars;

const productPayload = (overrides = {}) => ({
  title: 'Canon EOS R6 Mirrorless',
  description: 'Full frame mirrorless camera with two batteries and a 24-70mm lens',
  categoryId: String(cameras._id),
  subcategory: 'Mirrorless',
  brand: 'Canon',
  model: 'EOS R6',
  condition: 'like_new',
  pricing: { hourly: 300, daily: 1500, weekly: 8000 },
  securityDeposit: 5000,
  location: { city: 'Guntur', state: 'Andhra Pradesh', latitude: 16.3067, longitude: 80.4365 },
  specifications: { megapixels: 20 },
  ...overrides
});

const createApproved = async (overrides = {}, ownerAccount = owner) => {
  const res = await request(app).post('/api/products').set(ownerAccount.headers).send(productPayload(overrides));
  expect(res.status).toBe(201);
  const id = res.body.data.product.id;
  await request(app).patch(`/api/admin/products/${id}/status`).set(admin.headers).send({ status: 'approved' }).expect(200);
  return id;
};

beforeAll(async () => {
  if (process.env.TEST_MONGODB_URI) {
    await connectDatabase(process.env.TEST_MONGODB_URI);
  } else {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri());
  }
  await Promise.all([Category.init(), Product.init(), Booking.init(), User.init()]);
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
    Notification.deleteMany({})
  ]);
  admin = await createUser(['admin']);
  owner = await createUser(['customer', 'owner']);
  otherOwner = await createUser(['customer', 'owner']);
  customer = await createUser(['customer']);
  cameras = await Category.create({
    name: 'Cameras',
    slug: 'cameras',
    supportsHourly: true,
    subcategories: ['DSLR', 'Mirrorless'],
    specFields: [{ key: 'megapixels', label: 'Megapixels', type: 'number', required: true }]
  });
  cars = await Category.create({ name: 'Cars', slug: 'cars', supportsHourly: false });
});

describe('categories', () => {
  it('lists active categories publicly and hides inactive ones', async () => {
    await Category.create({ name: 'Hidden', slug: 'hidden', isActive: false });
    const res = await request(app).get('/api/categories');
    expect(res.status).toBe(200);
    expect(res.body.data.categories.map((c) => c.slug).sort()).toEqual(['cameras', 'cars']);
  });

  it('lets only admins create, update and delete categories', async () => {
    const denied = await request(app).post('/api/categories').set(owner.headers).send({ name: 'Drones' });
    expect(denied.status).toBe(403);

    const created = await request(app).post('/api/categories').set(admin.headers).send({ name: 'Drones' });
    expect(created.status).toBe(201);
    expect(created.body.data.category.slug).toBe('drones');

    const duplicate = await request(app).post('/api/categories').set(admin.headers).send({ name: 'Drones' });
    expect(duplicate.status).toBe(409);

    const id = created.body.data.category.id;
    const updated = await request(app).patch(`/api/categories/${id}`).set(admin.headers).send({ isActive: false });
    expect(updated.body.data.category.isActive).toBe(false);

    const removed = await request(app).delete(`/api/categories/${id}`).set(admin.headers);
    expect(removed.status).toBe(200);
  });

  it('refuses to delete a category that has listings', async () => {
    await createApproved();
    const res = await request(app).delete(`/api/categories/${cameras._id}`).set(admin.headers);
    expect(res.status).toBe(409);
  });
});

describe('product creation', () => {
  it('requires authentication and the owner role', async () => {
    const anonymous = await request(app).post('/api/products').send(productPayload());
    expect(anonymous.status).toBe(401);
    const asCustomer = await request(app).post('/api/products').set(customer.headers).send(productPayload());
    expect(asCustomer.status).toBe(403);
  });

  it('creates a pending listing owned by the caller and ignores client-supplied owner or status', async () => {
    const res = await request(app)
      .post('/api/products')
      .set(owner.headers)
      .send({ ...productPayload(), owner: String(otherOwner.user._id), status: 'approved' });
    expect(res.status).toBe(201);
    const stored = await Product.findById(res.body.data.product.id);
    expect(String(stored.owner)).toBe(String(owner.user._id));
    expect(stored.status).toBe('pending');
    expect(stored.location.point.coordinates).toEqual([80.4365, 16.3067]);
    expect(res.body.data.product.specifications.megapixels).toBe(20);
  });

  it('enforces category specification rules', async () => {
    const res = await request(app).post('/api/products').set(owner.headers).send(productPayload({ specifications: {} }));
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('specifications.megapixels');
  });

  it('rejects hourly pricing where the category does not support it', async () => {
    const res = await request(app)
      .post('/api/products')
      .set(owner.headers)
      .send(productPayload({ categoryId: String(cars._id), subcategory: undefined, specifications: {} }));
    expect(res.status).toBe(400);
  });

  it('rejects unknown subcategories and inactive categories', async () => {
    const badSub = await request(app).post('/api/products').set(owner.headers).send(productPayload({ subcategory: 'Polaroid' }));
    expect(badSub.status).toBe(400);
    await Category.updateOne({ _id: cameras._id }, { isActive: false });
    const inactive = await request(app).post('/api/products').set(owner.headers).send(productPayload());
    expect(inactive.status).toBe(400);
  });
});

describe('public visibility', () => {
  it('hides pending listings from search and from other users', async () => {
    const created = await request(app).post('/api/products').set(owner.headers).send(productPayload());
    const id = created.body.data.product.id;

    const search = await request(app).get('/api/products');
    expect(search.body.data.products).toHaveLength(0);

    expect((await request(app).get(`/api/products/${id}`)).status).toBe(404);
    expect((await request(app).get(`/api/products/${id}`).set(otherOwner.headers)).status).toBe(404);
    expect((await request(app).get(`/api/products/${id}`).set(owner.headers)).status).toBe(200);
    expect((await request(app).get(`/api/products/${id}`).set(admin.headers)).status).toBe(200);
  });

  it('shows approved listings without leaking owner contact details', async () => {
    const id = await createApproved();
    const res = await request(app).get(`/api/products/${id}`);
    expect(res.status).toBe(200);
    expect(res.body.data.product.owner.name).toBeTruthy();
    expect(res.body.data.product.owner.email).toBeUndefined();
    expect(res.body.data.product.owner.roles).toBeUndefined();
  });

  it('hides deactivated and suspended listings', async () => {
    const id = await createApproved();
    await request(app).patch(`/api/products/${id}`).set(owner.headers).send({ isActive: false }).expect(200);
    expect((await request(app).get('/api/products')).body.data.products).toHaveLength(0);

    await request(app).patch(`/api/products/${id}`).set(owner.headers).send({ isActive: true }).expect(200);
    await request(app).patch(`/api/admin/products/${id}/status`).set(admin.headers).send({ status: 'suspended', reason: 'Policy violation' }).expect(200);
    expect((await request(app).get('/api/products')).body.data.products).toHaveLength(0);
  });
});

describe('moderation', () => {
  it('is restricted to admins and notifies the owner', async () => {
    const created = await request(app).post('/api/products').set(owner.headers).send(productPayload());
    const id = created.body.data.product.id;

    const denied = await request(app).patch(`/api/admin/products/${id}/status`).set(owner.headers).send({ status: 'approved' });
    expect(denied.status).toBe(403);

    const noReason = await request(app).patch(`/api/admin/products/${id}/status`).set(admin.headers).send({ status: 'rejected' });
    expect(noReason.status).toBe(400);

    const rejected = await request(app)
      .patch(`/api/admin/products/${id}/status`)
      .set(admin.headers)
      .send({ status: 'rejected', reason: 'Photos are required' });
    expect(rejected.status).toBe(200);
    expect(await Notification.countDocuments({ user: owner.user._id })).toBe(1);
  });

  it('sends a rejected listing back to pending when the owner edits it', async () => {
    const created = await request(app).post('/api/products').set(owner.headers).send(productPayload());
    const id = created.body.data.product.id;
    await request(app).patch(`/api/admin/products/${id}/status`).set(admin.headers).send({ status: 'rejected', reason: 'Needs details' });
    const edited = await request(app).patch(`/api/products/${id}`).set(owner.headers).send({ description: 'Updated description with much more detail' });
    expect(edited.body.data.product.status).toBe('pending');
  });
});

describe('product updates and deletion', () => {
  it('lets only the owner or an admin change a listing', async () => {
    const id = await createApproved();
    const stranger = await request(app).patch(`/api/products/${id}`).set(otherOwner.headers).send({ title: 'Hijacked title' });
    expect(stranger.status).toBe(403);

    const mine = await request(app).patch(`/api/products/${id}`).set(owner.headers).send({ title: 'Canon EOS R6 Mark II' });
    expect(mine.status).toBe(200);
    expect(mine.body.data.product.title).toBe('Canon EOS R6 Mark II');
    expect(mine.body.data.product.status).toBe('approved');
  });

  it('rejects attempts to change owner or status through the update endpoint', async () => {
    const id = await createApproved();
    const res = await request(app).patch(`/api/products/${id}`).set(owner.headers).send({ status: 'approved', owner: String(otherOwner.user._id) });
    expect(res.status).toBe(400);
  });

  it('blocks deletion while bookings are open and allows it otherwise', async () => {
    const id = await createApproved();
    const booking = await Booking.create({
      product: id,
      customer: customer.user._id,
      owner: owner.user._id,
      startDate: new Date('2027-01-10'),
      endDate: new Date('2027-01-12'),
      status: 'confirmed',
      pricing: { unit: 'day', units: 2, rate: 1500, subtotal: 3000, securityDeposit: 5000, serviceFee: 150, total: 8150, currency: 'INR' }
    });

    expect((await request(app).delete(`/api/products/${id}`).set(otherOwner.headers)).status).toBe(403);
    expect((await request(app).delete(`/api/products/${id}`).set(owner.headers)).status).toBe(409);

    await Booking.updateOne({ _id: booking._id }, { status: 'completed' });
    expect((await request(app).delete(`/api/products/${id}`).set(owner.headers)).status).toBe(200);
    expect(await Product.countDocuments()).toBe(0);
  });

  it('lists only the caller’s own listings, including pending ones', async () => {
    await request(app).post('/api/products').set(owner.headers).send(productPayload());
    await request(app).post('/api/products').set(otherOwner.headers).send(productPayload({ title: 'Other owner camera' }));
    const res = await request(app).get('/api/products/mine').set(owner.headers);
    expect(res.body.data.products).toHaveLength(1);
    expect(res.body.data.products[0].title).toBe('Canon EOS R6 Mirrorless');
  });
});

describe('image uploads', () => {
  it('rejects non-image files and wrong content types', async () => {
    const id = await createApproved();
    const disguised = await request(app)
      .post(`/api/products/${id}/images`)
      .set(owner.headers)
      .attach('images', Buffer.from('<script>alert(1)</script> padding padding'), { filename: 'x.jpg', contentType: 'image/jpeg' });
    expect(disguised.status).toBe(400);

    const wrongType = await request(app)
      .post(`/api/products/${id}/images`)
      .set(owner.headers)
      .attach('images', Buffer.from('hello world, not an image'), { filename: 'x.txt', contentType: 'text/plain' });
    expect(wrongType.status).toBe(400);
  });

  it('rejects uploads from non-owners and requests without files', async () => {
    const id = await createApproved();
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
    const stranger = await request(app).post(`/api/products/${id}/images`).set(otherOwner.headers).attach('images', jpeg, { filename: 'a.jpg', contentType: 'image/jpeg' });
    expect(stranger.status).toBe(403);
    const empty = await request(app).post(`/api/products/${id}/images`).set(owner.headers);
    expect(empty.status).toBe(400);
  });

  it('reports a clear error when image storage is not configured', async () => {
    const id = await createApproved();
    const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(32)]);
    const res = await request(app).post(`/api/products/${id}/images`).set(owner.headers).attach('images', jpeg, { filename: 'a.jpg', contentType: 'image/jpeg' });
    expect(res.status).toBe(503);
  });
});

describe('search and filtering', () => {
  beforeEach(async () => {
    await createApproved({ title: 'Canon EOS R6 Mirrorless', brand: 'Canon', pricing: { hourly: 300, daily: 1500, weekly: 8000 } });
    await createApproved({
      title: 'Sony A7 III Camera',
      brand: 'Sony',
      model: 'A7 III',
      condition: 'good',
      pricing: { daily: 1200 },
      location: { city: 'Vijayawada', latitude: 16.5062, longitude: 80.648 }
    });
    await createApproved(
      {
        title: 'Toyota Innova Crysta',
        description: 'Seven seater family car with driver optional',
        categoryId: String(cars._id),
        subcategory: undefined,
        brand: 'Toyota',
        pricing: { daily: 4500 },
        specifications: {},
        location: { city: 'Hyderabad', latitude: 17.385, longitude: 78.4867 }
      },
      otherOwner
    );
  });

  it('returns paginated results with metadata', async () => {
    const res = await request(app).get('/api/products?limit=2&page=2');
    expect(res.status).toBe(200);
    expect(res.body.data.products).toHaveLength(1);
    expect(res.body.meta).toEqual({ page: 2, limit: 2, total: 3, totalPages: 2 });
  });

  it('searches by title, brand and description text', async () => {
    const byBrand = await request(app).get('/api/products?q=Sony');
    expect(byBrand.body.data.products.map((p) => p.brand)).toEqual(['Sony']);
    const byDescription = await request(app).get('/api/products?q=seven seater');
    expect(byDescription.body.data.products[0].title).toBe('Toyota Innova Crysta');
  });

  it('filters by category slug, price range, condition and city', async () => {
    const category = await request(app).get('/api/products?category=cars');
    expect(category.body.data.products).toHaveLength(1);

    const price = await request(app).get('/api/products?minPrice=1300&maxPrice=2000');
    expect(price.body.data.products.map((p) => p.brand)).toEqual(['Canon']);

    const condition = await request(app).get('/api/products?condition=good');
    expect(condition.body.data.products.map((p) => p.brand)).toEqual(['Sony']);

    const city = await request(app).get('/api/products?city=vijay');
    expect(city.body.data.products).toHaveLength(1);
  });

  it('returns nothing for an unknown category', async () => {
    const res = await request(app).get('/api/products?category=does-not-exist');
    expect(res.body.data.products).toHaveLength(0);
  });

  it('filters by rental unit', async () => {
    const res = await request(app).get('/api/products?rentalUnit=weekly');
    expect(res.body.data.products.map((p) => p.brand)).toEqual(['Canon']);
  });

  it('filters by minimum rating', async () => {
    await Product.updateOne({ brand: 'Sony' }, { ratingAverage: 4.6, ratingCount: 10 });
    const res = await request(app).get('/api/products?minRating=4');
    expect(res.body.data.products.map((p) => p.brand)).toEqual(['Sony']);
  });

  it('filters by location radius', async () => {
    const near = await request(app).get('/api/products?lat=16.3067&lng=80.4365&radiusKm=50');
    expect(near.body.data.products.map((p) => p.brand).sort()).toEqual(['Canon', 'Sony']);
    const wide = await request(app).get('/api/products?lat=16.3067&lng=80.4365&radiusKm=500');
    expect(wide.body.data.products).toHaveLength(3);
  });

  it('sorts by price in both directions', async () => {
    const asc = await request(app).get('/api/products?sort=price_asc');
    expect(asc.body.data.products.map((p) => p.pricing.daily)).toEqual([1200, 1500, 4500]);
    const desc = await request(app).get('/api/products?sort=price_desc');
    expect(desc.body.data.products.map((p) => p.pricing.daily)).toEqual([4500, 1500, 1200]);
  });

  it('excludes products with confirmed bookings or blocked dates in the requested range', async () => {
    const canon = await Product.findOne({ brand: 'Canon' });
    const sony = await Product.findOne({ brand: 'Sony' });
    const pricing = { unit: 'day', units: 3, rate: 1500, subtotal: 4500, securityDeposit: 0, serviceFee: 0, total: 4500, currency: 'INR' };

    await Booking.create({
      product: canon._id,
      customer: customer.user._id,
      owner: owner.user._id,
      startDate: new Date('2027-02-10'),
      endDate: new Date('2027-02-13'),
      status: 'confirmed',
      pricing
    });
    await Product.updateOne({ _id: sony._id }, { $push: { blockedDates: { startDate: new Date('2027-02-12'), endDate: new Date('2027-02-15') } } });

    const overlapping = await request(app).get('/api/products?startDate=2027-02-11&endDate=2027-02-13');
    expect(overlapping.body.data.products.map((p) => p.brand)).toEqual(['Toyota']);

    const adjacent = await request(app).get('/api/products?startDate=2027-02-13&endDate=2027-02-14');
    expect(adjacent.body.data.products.map((p) => p.brand).sort()).toEqual(['Canon', 'Toyota']);

    await Booking.updateOne({ product: canon._id }, { status: 'pending' });
    const pendingDoesNotBlock = await request(app).get('/api/products?startDate=2027-02-11&endDate=2027-02-13');
    expect(pendingDoesNotBlock.body.data.products.map((p) => p.brand).sort()).toEqual(['Canon', 'Toyota']);
  });

  it('rejects invalid query parameters', async () => {
    expect((await request(app).get('/api/products?minPrice=abc')).status).toBe(400);
    expect((await request(app).get('/api/products?q[$ne]=x')).status).toBe(400);
  });
});
