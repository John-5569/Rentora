import { env } from '../config/env.js';

export const sendMail = async ({ to, subject, text }) => {
  if (env.NODE_ENV === 'production') {
    throw new Error('Mail provider is not configured for production');
  }
  if (env.NODE_ENV === 'development') {
    console.log(`[development mail] to=${to} subject="${subject}"\n${text}`);
  }
  return { delivered: false, mode: 'development-console' };
};
