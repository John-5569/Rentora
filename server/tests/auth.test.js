import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/db.js';
import { User } from '../src/models/User.js';
import { authorize } from '../src/middleware/auth.js';

let mongo;
let app;

const validUser = { name: 'Asha Rao', email: 'asha@example.com', password: 'Password123' };

beforeAll(async () => {
  if (process.env.TEST_MONGODB_URI) {
    await connectDatabase(process.env.TEST_MONGODB_URI);
  } else {
    mongo = await MongoMemoryServer.create();
    await connectDatabase(mongo.getUri());
  }
  await User.init();
  app = createApp();
});

afterAll(async () => {
  await disconnectDatabase();
  if (mongo) await mongo.stop();
});

beforeEach(async () => {
  await mongoose.connection.db.dropDatabase();
  await User.init();
});

describe('registration', () => {
  it('creates a user and never exposes the password hash', async () => {
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(201);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.user.email).toBe('asha@example.com');
    expect(res.body.data.user.passwordHash).toBeUndefined();

    const stored = await User.findOne({ email: validUser.email }).select('+passwordHash');
    expect(stored.passwordHash).not.toBe(validUser.password);
  });

  it('rejects duplicate emails', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).post('/api/auth/register').send(validUser);
    expect(res.status).toBe(409);
  });

  it('rejects weak passwords with field errors', async () => {
    const res = await request(app).post('/api/auth/register').send({ ...validUser, password: 'short' });
    expect(res.status).toBe(400);
    expect(res.body.errors[0].field).toBe('password');
  });

  it('does not allow self-assigning the admin role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, roles: ['admin'] });
    expect(res.status).toBe(400);
  });
});

describe('login', () => {
  beforeEach(async () => {
    await request(app).post('/api/auth/register').send(validUser);
  });

  it('returns a token for valid credentials', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: validUser.email, password: validUser.password });
    expect(res.status).toBe(200);
    expect(res.body.data.token).toBeTruthy();
  });

  it('rejects wrong passwords and unknown emails identically', async () => {
    const wrong = await request(app).post('/api/auth/login').send({ email: validUser.email, password: 'Wrong12345' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'none@example.com', password: 'Wrong12345' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it('blocks suspended accounts', async () => {
    await User.updateOne({ email: validUser.email }, { status: 'suspended' });
    const res = await request(app).post('/api/auth/login').send({ email: validUser.email, password: validUser.password });
    expect(res.status).toBe(403);
  });
});

describe('authentication middleware', () => {
  it('rejects requests without a token', async () => {
    const res = await request(app).get('/api/auth/me');
    expect(res.status).toBe(401);
  });

  it('rejects malformed tokens', async () => {
    const res = await request(app).get('/api/auth/me').set('Authorization', 'Bearer not-a-token');
    expect(res.status).toBe(401);
  });

  it('returns the current user for a valid token', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.user.email).toBe(validUser.email);
  });

  it('rejects a valid token once the account is suspended', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    await User.updateOne({ email: validUser.email }, { status: 'suspended' });
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${reg.body.data.token}`);
    expect(res.status).toBe(403);
  });
});

describe('role authorization', () => {
  const run = (roles, allowed) => {
    let result;
    authorize(...allowed)({ user: { roles } }, {}, (error) => {
      result = error;
    });
    return result;
  };

  it('allows a matching role', () => {
    expect(run(['owner'], ['owner', 'admin'])).toBeUndefined();
  });

  it('forbids a non-matching role', () => {
    expect(run(['customer'], ['admin']).statusCode).toBe(403);
  });
});

describe('profile', () => {
  it('lets a customer become an owner but never an admin', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const auth = { Authorization: `Bearer ${reg.body.data.token}` };

    const upgrade = await request(app).patch('/api/auth/me').set(auth).send({ addOwnerRole: true });
    expect(upgrade.status).toBe(200);
    expect(upgrade.body.data.user.roles).toEqual(['customer', 'owner']);

    const escalate = await request(app).patch('/api/auth/me').set(auth).send({ roles: ['admin'] });
    expect(escalate.status).toBe(400);
  });

  it('changes password only with the correct current password', async () => {
    const reg = await request(app).post('/api/auth/register').send(validUser);
    const auth = { Authorization: `Bearer ${reg.body.data.token}` };

    const bad = await request(app).post('/api/auth/change-password').set(auth).send({ currentPassword: 'Nope12345', newPassword: 'NewPass12345' });
    expect(bad.status).toBe(400);

    const good = await request(app).post('/api/auth/change-password').set(auth).send({ currentPassword: validUser.password, newPassword: 'NewPass12345' });
    expect(good.status).toBe(200);

    const login = await request(app).post('/api/auth/login').send({ email: validUser.email, password: 'NewPass12345' });
    expect(login.status).toBe(200);
  });
});

describe('password reset', () => {
  it('responds identically for unknown emails', async () => {
    const res = await request(app).post('/api/auth/forgot-password').send({ email: 'ghost@example.com' });
    expect(res.status).toBe(200);
  });

  it('resets the password with a valid token and rejects reuse', async () => {
    await request(app).post('/api/auth/register').send(validUser);
    await request(app).post('/api/auth/forgot-password').send({ email: validUser.email });
    const stored = await User.findOne({ email: validUser.email }).select('+passwordResetTokenHash');
    expect(stored.passwordResetTokenHash).toBeTruthy();

    const { generateResetToken } = await import('../src/utils/token.js');
    const { token, hash } = generateResetToken();
    stored.passwordResetTokenHash = hash;
    await stored.save();

    const ok = await request(app).post('/api/auth/reset-password').send({ token, password: 'Another12345' });
    expect(ok.status).toBe(200);

    const reuse = await request(app).post('/api/auth/reset-password').send({ token, password: 'Another67890' });
    expect(reuse.status).toBe(400);

    const login = await request(app).post('/api/auth/login').send({ email: validUser.email, password: 'Another12345' });
    expect(login.status).toBe(200);
  });
});

describe('error handling', () => {
  it('returns a consistent 404 body', async () => {
    const res = await request(app).get('/api/unknown');
    expect(res.status).toBe(404);
    expect(res.body.success).toBe(false);
  });
});
