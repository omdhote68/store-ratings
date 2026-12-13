import { existsSync } from 'fs';
import { resolve } from 'path';

const envFile = resolve(__dirname, '../../.env');
if (existsSync(envFile)) process.loadEnvFile(envFile);

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable ${name}. See backend/.env.example`);
  return value;
}

export const env = {
  get port() {
    return Number(process.env.PORT ?? 3000);
  },
  get databaseUrl() {
    return required('DATABASE_URL');
  },
  get jwtSecret() {
    const secret = required('JWT_SECRET');
    if (secret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
    return secret;
  },
  get cookieSecure() {
    return process.env.COOKIE_SECURE === 'true';
  },
};
