import crypto from 'crypto';
import { Product } from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';

const LOCK_TTL_MS = 10000;
const MAX_ATTEMPTS = 25;
const RETRY_DELAY_MS = 40;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const withProductLock = async (productId, fn) => {
  const token = crypto.randomUUID();
  let acquired = false;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + LOCK_TTL_MS);
    const updated = await Product.findOneAndUpdate(
      {
        _id: productId,
        $or: [{ bookingLock: null }, { bookingLock: { $exists: false } }, { bookingLockExpiresAt: { $lte: now } }]
      },
      { $set: { bookingLock: token, bookingLockExpiresAt: expiresAt } },
      { new: true, projection: { _id: 1 } }
    );
    if (updated) {
      acquired = true;
      break;
    }
    await wait(RETRY_DELAY_MS);
  }

  if (!acquired) {
    throw ApiError.conflict('This product is currently processing another booking request. Please try again.');
  }

  try {
    return await fn();
  } finally {
    await Product.updateOne(
      { _id: productId, bookingLock: token },
      { $set: { bookingLock: null, bookingLockExpiresAt: null } }
    );
  }
};
