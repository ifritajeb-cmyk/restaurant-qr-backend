import dotenv from 'dotenv';
dotenv.config();

function required(name: string): string {
  const value = process.env[name];
  if (value === undefined || value === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function optional(name: string, fallback: string): string {
  return process.env[name] ?? fallback;
}

export const env = {
  PORT:           parseInt(optional('PORT', '3001'), 10),
  NODE_ENV:       optional('NODE_ENV', 'development'),

  // MySQL connection
  DB_HOST:        optional('DB_HOST', 'localhost'),
  DB_PORT:        parseInt(optional('DB_PORT', '3306'), 10),
  DB_USER:        optional('DB_USER', 'root'),
  DB_PASSWORD:    optional('DB_PASSWORD', ''),
  DB_NAME:        optional('DB_NAME', 'restaurant_qr'),

  JWT_SECRET:     required('JWT_SECRET'),
  JWT_EXPIRES_IN: optional('JWT_EXPIRES_IN', '12h'),
  CLIENT_URL:     optional('CLIENT_URL', 'http://localhost:3000'),
} as const;
