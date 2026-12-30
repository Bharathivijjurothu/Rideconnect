import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

export const env = {
  PORT: Number(process.env.PORT) || 5000,
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/rideconnect',
  JWT_SECRET: process.env.JWT_SECRET || 'rideconnect-dev-secret-change-in-production',
  JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '7d',
  GOOGLE_MAPS_SERVER_API_KEY: process.env.GOOGLE_MAPS_SERVER_API_KEY || '',
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || '',
  RAZORPAY_KEY_SECRET: process.env.RAZORPAY_KEY_SECRET || '',
  SMTP_HOST: process.env.SMTP_HOST || '',
  SMTP_PORT: Number(process.env.SMTP_PORT) || 587,
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  SMTP_FROM: process.env.SMTP_FROM || 'Rideconnect <noreply@rideconnect.local>',
  GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
  GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
  GEMINI_EMBEDDING_MODEL: process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-001',
  OPENAI_API_KEY: process.env.OPENAI_API_KEY || '',
  OPENAI_MODEL: process.env.OPENAI_MODEL || 'gpt-4o-mini',
  DEFAULT_PETROL_PRICE: Number(process.env.DEFAULT_PETROL_PRICE_PER_LITER) || 108,
  DEFAULT_DIESEL_PRICE: Number(process.env.DEFAULT_DIESEL_PRICE_PER_LITER) || 96,
  DEFAULT_EV_COST_PER_KM: Number(process.env.DEFAULT_EV_COST_PER_KM) || 1.8,
  UPLOADS_DIR: path.resolve(__dirname, '../../uploads'),
  PRIVATE_UPLOADS_DIR: path.resolve(__dirname, '../../uploads/private'),
  PUBLIC_UPLOADS_DIR: path.resolve(__dirname, '../../uploads/public'),
};
