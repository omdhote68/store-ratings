import { z } from 'zod';

// Mirrors the server rules for quick feedback. The server remains the authority.
export const name = z.string().trim().min(20, 'Name must be 20 to 60 characters').max(60, 'Name must be 20 to 60 characters');
export const accountName = z.string().trim().min(1, 'Name is required');
export const address = z.string().trim().min(1, 'Address is required').max(400, 'Address must be at most 400 characters');
export const email = z.string().trim().email('Enter a valid email address');
export const password = z
  .string()
  .min(8, 'Password must be 8 to 16 characters')
  .max(16, 'Password must be 8 to 16 characters')
  .regex(/[A-Z]/, 'Password must include an uppercase letter')
  .regex(/[^A-Za-z0-9\s]/, 'Password must include a special character');

export const HINTS = {
  name: '20 to 60 characters',
  address: 'Up to 400 characters',
  password: '8 to 16 characters, with an uppercase letter and a special character',
};
