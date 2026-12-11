import { ApiError } from './ApiError.js';

const KEY_PATTERN = /^[A-Za-z0-9_ -]{1,40}$/;
const MAX_KEYS = 30;
const MAX_TEXT_LENGTH = 200;

const isMissing = (value) => value === undefined || value === null || value === '';

const checkFieldType = (field, value) => {
  if (field.type === 'number') return typeof value === 'number' ? null : `${field.label} must be a number`;
  if (field.type === 'boolean') return typeof value === 'boolean' ? null : `${field.label} must be true or false`;
  if (field.type === 'select') {
    return field.options.includes(value) ? null : `${field.label} must be one of: ${field.options.join(', ')}`;
  }
  return typeof value === 'string' ? null : `${field.label} must be text`;
};

export const validateSpecifications = (category, specifications = {}) => {
  const problems = [];
  const entries = Object.entries(specifications);

  if (entries.length > MAX_KEYS) {
    problems.push({ field: 'specifications', message: `At most ${MAX_KEYS} specifications are allowed` });
  }

  for (const [key, value] of entries) {
    if (!KEY_PATTERN.test(key)) {
      problems.push({ field: `specifications.${key}`, message: 'Name may only contain letters, numbers, spaces, hyphens and underscores' });
    } else if (typeof value === 'string' && value.length > MAX_TEXT_LENGTH) {
      problems.push({ field: `specifications.${key}`, message: `Value must be at most ${MAX_TEXT_LENGTH} characters` });
    }
  }

  for (const field of category.specFields || []) {
    const value = specifications[field.key];
    if (isMissing(value)) {
      if (field.required) problems.push({ field: `specifications.${field.key}`, message: `${field.label} is required` });
      continue;
    }
    const message = checkFieldType(field, value);
    if (message) problems.push({ field: `specifications.${field.key}`, message });
  }

  if (problems.length) throw ApiError.badRequest('Invalid specifications', problems);
  return specifications;
};
