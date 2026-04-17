import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2';
import { db } from '../config/db';
import { env } from '../config/env';
import { AuthPayload } from '../types';
import { AppError } from '../middleware/error.middleware';

interface UserRow extends RowDataPacket {
  id: string;
  name: string;
  email: string;
  password: string;
  role: 'admin' | 'server' | 'kitchen';
  is_active: boolean;
  created_at: Date;
}

export async function login(email: string, password: string) {
  const [rows] = await db.query<UserRow[]>(
    'SELECT * FROM users WHERE email = ? AND is_active = 1 LIMIT 1',
    [email.toLowerCase().trim()],
  );

  const user = rows[0];
  if (!user) throw new AppError(401, 'Invalid email or password');

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) throw new AppError(401, 'Invalid email or password');

  const payload: AuthPayload = { id: user.id, role: user.role, email: user.email };
  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  } as jwt.SignOptions);

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function createStaffUser(data: {
  name: string;
  email: string;
  password: string;
  role: 'server' | 'kitchen';
}) {
  const id     = crypto.randomUUID();
  const hashed = await hashPassword(data.password);

  await db.execute(
    'INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, ?)',
    [id, data.name, data.email.toLowerCase().trim(), hashed, data.role],
  );

  const [rows] = await db.query<UserRow[]>(
    'SELECT id, name, email, role, is_active, created_at FROM users WHERE id = ?',
    [id],
  );
  return rows[0];
}

export async function listStaff() {
  const [rows] = await db.query<UserRow[]>(
    `SELECT id, name, email, role, is_active, created_at
     FROM users
     WHERE role IN ('server','kitchen')
     ORDER BY created_at DESC`,
  );
  return rows;
}

export async function deleteStaff(id: string) {
  const [check] = await db.query<UserRow[]>(
    "SELECT id FROM users WHERE id = ? AND role != 'admin'",
    [id],
  );
  if (!check[0]) throw new AppError(404, 'Staff member not found');
  await db.execute('DELETE FROM users WHERE id = ?', [id]);
}

export async function toggleStaffActive(id: string) {
  const [check] = await db.query<UserRow[]>(
    "SELECT id FROM users WHERE id = ? AND role != 'admin'",
    [id],
  );
  if (!check[0]) throw new AppError(404, 'Staff member not found');

  await db.execute(
    'UPDATE users SET is_active = NOT is_active, updated_at = NOW() WHERE id = ?',
    [id],
  );

  const [rows] = await db.query<UserRow[]>(
    'SELECT id, name, email, role, is_active FROM users WHERE id = ?',
    [id],
  );
  return rows[0];
}
