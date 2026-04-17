import { Request } from 'express';

// ─── Domain types ─────────────────────────────────────────────────────────────

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'cancelled';

// ─── Express extensions ───────────────────────────────────────────────────────

export interface AuthPayload {
  id: string;
  role: 'admin' | 'server' | 'kitchen';
  email: string;
}

export interface AuthRequest extends Request {
  user?: AuthPayload;
}

// ─── API input types ──────────────────────────────────────────────────────────

export interface OrderItemInput {
  menuItemId: string;
  quantity: number;
  note?: string;
}

export interface PlaceOrderInput {
  tableToken: string;
  items: OrderItemInput[];
  customerNote?: string;
}
