import { z } from 'zod';

const email = z.string().trim().toLowerCase().email('Enter a valid email address');

const password = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[A-Za-z]/, 'Include at least one letter')
  .regex(/[0-9]/, 'Include at least one number');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password')
});

export const registerSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  email,
  password,
  wantsToList: z.boolean().default(false)
});

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name'),
  phone: z
    .string()
    .trim()
    .refine((value) => value === '' || /^[0-9+\-\s]{7,20}$/.test(value), 'Enter a valid phone number')
});
