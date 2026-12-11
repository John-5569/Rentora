import { ZodError } from 'zod';
import { ApiError } from '../utils/ApiError.js';
import { env } from '../config/env.js';

export const notFoundHandler = (req, res, next) => {
  next(ApiError.notFound(`Route ${req.method} ${req.originalUrl} not found`));
};

const normalizeError = (error) => {
  if (error instanceof ApiError) return error;
  if (error instanceof ZodError) {
    return ApiError.badRequest(
      'Validation failed',
      error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message }))
    );
  }
  if (error.name === 'ValidationError' && error.errors) {
    return ApiError.badRequest(
      'Validation failed',
      Object.values(error.errors).map((item) => ({ field: item.path, message: item.message }))
    );
  }
  if (error.name === 'CastError') return ApiError.badRequest(`Invalid value for ${error.path}`);
  if (error.code === 11000) {
    const field = Object.keys(error.keyPattern || {})[0] || 'field';
    return ApiError.conflict(`A record with this ${field} already exists`);
  }
  if (error.name === 'MulterError') {
    const message = error.code === 'LIMIT_FILE_SIZE' ? 'Each image must be 5 MB or smaller' : 'Invalid image upload';
    return ApiError.badRequest(message);
  }
  if (error.type === 'entity.parse.failed') return ApiError.badRequest('Malformed JSON body');
  return new ApiError(500, 'Internal server error');
};

export const errorHandler = (error, req, res, next) => {
  const normalized = normalizeError(error);
  if (normalized.statusCode >= 500 && env.NODE_ENV !== 'test') {
    console.error(error);
  }
  const body = { success: false, message: normalized.message };
  if (normalized.details) body.errors = normalized.details;
  res.status(normalized.statusCode).json(body);
};
