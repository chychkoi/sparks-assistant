import dotenv from 'dotenv';
import { resolve } from 'path';

dotenv.config({ path: resolve(process.cwd(), '../../.env') });

export const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '3001', 10),
  DATABASE_URL: process.env.DATABASE_URL!,
  JWT_SECRET: process.env.JWT_SECRET!,
  JWT_REFRESH_SECRET: process.env.JWT_REFRESH_SECRET!,
  OPENAI_API_KEY: process.env.OPENAI_API_KEY!,
  CORS_ORIGIN: process.env.CORS_ORIGIN?.split(',').map(s => s.trim()) || ['http://localhost:5173', 'http://localhost:3001'],
  STORAGE_PATH: resolve(process.cwd(), process.env.STORAGE_PATH || '../../storage'),
  ADMIN_EMAIL: process.env.ADMIN_EMAIL || 'admin@sparks.app',
  ADMIN_PASSWORD: process.env.ADMIN_PASSWORD || 'admin123456',
};
