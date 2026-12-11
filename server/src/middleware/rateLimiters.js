import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const build = (windowMs, limit, message) =>
  rateLimit({
    windowMs,
    limit: env.NODE_ENV === 'test' ? 10000 : limit,
    standardHeaders: true,
    legacyHeaders: false,
    message: { success: false, message }
  });

export const apiLimiter = build(15 * 60 * 1000, 300, 'Too many requests, please try again later');
export const authLimiter = build(15 * 60 * 1000, 20, 'Too many authentication attempts, please try again later');
