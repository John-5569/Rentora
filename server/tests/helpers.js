import request from 'supertest';
import { User } from '../src/models/User.js';
import { signAccessToken } from '../src/utils/token.js';

let counter = 0;

export const createUser = async (roles = ['customer'], overrides = {}) => {
  counter += 1;
  const user = await User.create({
    name: `Test User ${counter}`,
    email: `user${counter}-${Date.now()}@example.com`,
    passwordHash: await User.hashPassword('Password123'),
    roles,
    ...overrides
  });
  return { user, token: signAccessToken(user), headers: { Authorization: `Bearer ${signAccessToken(user)}` } };
};

export const registerViaApi = (app, body) => request(app).post('/api/auth/register').send(body);
