import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  DATABASE_URL: z.string().min(1).default('postgresql://clientpulse:clientpulse@localhost:5432/clientpulse?schema=public'),
  JWT_SECRET: z.string().min(16).default('dev-clientpulse-jwt-secret-change-in-production'),
  JWT_EXPIRES_IN: z.string().default('1d'),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === 'true'))
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

if (raw.NODE_ENV === 'production' && raw.JWT_SECRET === 'dev-clientpulse-jwt-secret-change-in-production') {
  throw new Error('JWT_SECRET must be explicitly set in production');
}

export const env = {
  ...raw,
  isProduction: raw.NODE_ENV === 'production',
  cookieSecure: raw.COOKIE_SECURE ?? raw.NODE_ENV === 'production',
  corsOrigins: raw.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean)
};

export const AUTH_COOKIE_NAME = 'cp_token';
