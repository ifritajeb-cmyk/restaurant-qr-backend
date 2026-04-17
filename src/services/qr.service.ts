import QRCode from 'qrcode';
import crypto from 'crypto';
import { RowDataPacket } from 'mysql2';
import { db } from '../config/db';
import { env } from '../config/env';
import { AppError } from '../middleware/error.middleware';

interface TableRow extends RowDataPacket {
  id: string; number: number; label: string | null;
  capacity: number; qr_token: string; qr_url: string | null;
  is_active: boolean; created_at: Date;
}

async function buildQR(token: string): Promise<string> {
  const url = `${env.CLIENT_URL}/menu?t=${token}`;
  return QRCode.toDataURL(url, {
    width: 512,
    margin: 2,
    color: { dark: '#1a1a1a', light: '#ffffff' },
    errorCorrectionLevel: 'M',
  });
}

export async function createTable(data: {
  number: number; label?: string; capacity?: number;
}) {
  const id    = crypto.randomUUID();
  const token = crypto.randomBytes(32).toString('hex');
  const qrUrl = await buildQR(token);

  await db.execute(
    'INSERT INTO restaurant_tables (id, number, label, capacity, qr_token, qr_url) VALUES (?, ?, ?, ?, ?, ?)',
    [id, data.number, data.label ?? null, data.capacity ?? 4, token, qrUrl],
  );

  const [rows] = await db.query<TableRow[]>(
    'SELECT * FROM restaurant_tables WHERE id = ?', [id],
  );
  return rows[0];
}

export async function generateTableQR(tableId: string): Promise<string> {
  const [check] = await db.query<TableRow[]>(
    'SELECT id FROM restaurant_tables WHERE id = ?', [tableId],
  );
  if (!check[0]) throw new AppError(404, 'Table not found');

  const token = crypto.randomBytes(32).toString('hex');
  const qrUrl = await buildQR(token);

  await db.execute(
    'UPDATE restaurant_tables SET qr_token = ?, qr_url = ? WHERE id = ?',
    [token, qrUrl, tableId],
  );
  return qrUrl;
}

export async function getTables() {
  const [rows] = await db.query<TableRow[]>(
    'SELECT * FROM restaurant_tables ORDER BY number',
  );
  return rows;
}

export async function verifyTableToken(token: string) {
  const [rows] = await db.query<TableRow[]>(
    'SELECT id, number, label, capacity FROM restaurant_tables WHERE qr_token = ? AND is_active = 1 LIMIT 1',
    [token],
  );
  if (!rows[0]) throw new AppError(404, 'Invalid or expired QR code');
  return rows[0];
}

export async function deleteTable(id: string) {
  const [result]: any = await db.execute(
    'DELETE FROM restaurant_tables WHERE id = ?', [id],
  );
  if (result.affectedRows === 0) throw new AppError(404, 'Table not found');
}
