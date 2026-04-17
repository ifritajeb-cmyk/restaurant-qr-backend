import crypto from 'crypto';
import { RowDataPacket } from 'mysql2';
import { db } from '../config/db';
import { PlaceOrderInput, OrderStatus } from '../types';
import { AppError } from '../middleware/error.middleware';

interface OrderRow extends RowDataPacket {
  id: string; table_id: string; table_number: number;
  status: OrderStatus; customer_note: string | null;
  total_amount: string; created_at: Date; updated_at: Date;
}

interface OrderItemRow extends RowDataPacket {
  id: string; order_id: string; menu_item_id: string | null;
  item_name: string; item_price: string;
  quantity: number; note: string | null; created_at: Date;
}

interface MenuItemCheckRow extends RowDataPacket {
  id: string; name: string; price: string; is_available: boolean;
}

interface TableRow extends RowDataPacket {
  id: string; number: number;
}

const STATUS_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending:   ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['ready', 'cancelled'],
  ready:     ['served', 'cancelled'],
  served:    [],
  cancelled: [],
};

// ─── Public ───────────────────────────────────────────────────────────────────

export async function placeOrder(input: PlaceOrderInput) {
  const { tableToken, items, customerNote } = input;
  if (!items?.length) throw new AppError(400, 'Order must contain at least one item');

  // Verify QR token
  const [tableRows] = await db.query<TableRow[]>(
    'SELECT id, number FROM restaurant_tables WHERE qr_token = ? AND is_active = 1 LIMIT 1',
    [tableToken],
  );
  const table = tableRows[0];
  if (!table) throw new AppError(404, 'Invalid or expired QR code');

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Fetch items server-side — never trust client prices
    const itemIds = items.map(i => i.menuItemId);
    const placeholders = itemIds.map(() => '?').join(',');
    const [menuRows] = await conn.query<MenuItemCheckRow[]>(
      `SELECT id, name, price, is_available FROM menu_items WHERE id IN (${placeholders})`,
      itemIds,
    );
    const menuMap = new Map(menuRows.map(r => [r.id, r]));

    // Validate
    for (const item of items) {
      const m = menuMap.get(item.menuItemId);
      if (!m) throw new AppError(400, `Item not found: ${item.menuItemId}`);
      if (!m.is_available) throw new AppError(400, `Item unavailable: ${m.name}`);
      if (item.quantity < 1 || item.quantity > 99) {
        throw new AppError(400, `Invalid quantity for: ${m.name}`);
      }
    }

    // Total
    const total = items.reduce((sum, item) => {
      return sum + parseFloat(menuMap.get(item.menuItemId)!.price) * item.quantity;
    }, 0);

    // Insert order
    const orderId = crypto.randomUUID();
    await conn.execute(
      `INSERT INTO orders (id, table_id, table_number, customer_note, total_amount)
       VALUES (?, ?, ?, ?, ?)`,
      [orderId, table.id, table.number, customerNote ?? null, total.toFixed(2)],
    );

    // Insert order items
    for (const item of items) {
      const m = menuMap.get(item.menuItemId)!;
      await conn.execute(
        `INSERT INTO order_items (id, order_id, menu_item_id, item_name, item_price, quantity, note)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [crypto.randomUUID(), orderId, item.menuItemId, m.name, m.price, item.quantity, item.note ?? null],
      );
    }

    await conn.commit();
    return getOrderById(orderId);
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// ─── Shared ───────────────────────────────────────────────────────────────────

export async function getOrderById(id: string) {
  const [orders] = await db.query<OrderRow[]>('SELECT * FROM orders WHERE id = ?', [id]);
  if (!orders[0]) throw new AppError(404, 'Order not found');

  const [items] = await db.query<OrderItemRow[]>(
    'SELECT * FROM order_items WHERE order_id = ? ORDER BY created_at',
    [id],
  );
  return { ...orders[0], items };
}

// ─── Staff ────────────────────────────────────────────────────────────────────

export async function getActiveOrders() {
  const [orders] = await db.query<OrderRow[]>(
    `SELECT * FROM orders
     WHERE status IN ('pending','confirmed','preparing','ready')
     ORDER BY created_at ASC`,
  );
  if (!orders.length) return [];

  const ids = orders.map(o => o.id);
  const placeholders = ids.map(() => '?').join(',');
  const [items] = await db.query<OrderItemRow[]>(
    `SELECT * FROM order_items WHERE order_id IN (${placeholders}) ORDER BY created_at`,
    ids,
  );

  const byOrder = new Map<string, OrderItemRow[]>();
  for (const item of items) {
    const list = byOrder.get(item.order_id) ?? [];
    list.push(item);
    byOrder.set(item.order_id, list);
  }

  return orders.map(o => ({ ...o, items: byOrder.get(o.id) ?? [] }));
}

export async function updateOrderStatus(id: string, newStatus: string) {
  const [rows] = await db.query<OrderRow[]>(
    'SELECT status FROM orders WHERE id = ? LIMIT 1',
    [id],
  );
  if (!rows[0]) throw new AppError(404, 'Order not found');

  const allowed = STATUS_TRANSITIONS[rows[0].status];
  if (!allowed.includes(newStatus as OrderStatus)) {
    throw new AppError(
      400,
      `Cannot transition from '${rows[0].status}' to '${newStatus}'`,
    );
  }

  await db.execute(
    'UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?',
    [newStatus, id],
  );
  return getOrderById(id);
}

export async function markOrderPaid(id: string) {
  const [rows] = await db.query<OrderRow[]>(
    'SELECT id, paid_at FROM orders WHERE id = ? LIMIT 1',
    [id],
  );
  if (!rows[0]) throw new AppError(404, 'Order not found');
  await db.execute('UPDATE orders SET paid_at = NOW(3) WHERE id = ?', [id]);
  return getOrderById(id);
}

// ─── Admin ────────────────────────────────────────────────────────────────────

export async function getOrderHistory(opts: {
  limit?: number; offset?: number;
  status?: string; tableNumber?: number; date?: string;
}) {
  const conditions: string[] = [];
  const vals: any[] = [];

  if (opts.status)      { conditions.push('status = ?');       vals.push(opts.status); }
  if (opts.tableNumber) { conditions.push('table_number = ?'); vals.push(opts.tableNumber); }
  if (opts.date)        { conditions.push('DATE(created_at) = ?'); vals.push(opts.date); }

  const where  = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit  = opts.limit  ?? 50;
  const offset = opts.offset ?? 0;

  const [orders] = await db.query<OrderRow[]>(
    `SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...vals, limit, offset],
  );
  const [countRows] = await db.query<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM orders ${where}`,
    vals,
  );

  return {
    orders,
    total:  (countRows[0] as any).total as number,
    limit,
    offset,
  };
}

export async function getAnalyticsSummary() {
  const [[summary]] = await db.query<RowDataPacket[]>(`
    SELECT
      COUNT(CASE WHEN paid_at IS NOT NULL THEN 1 END)                                AS total_orders,
      COALESCE(SUM(CASE WHEN paid_at IS NOT NULL THEN total_amount END), 0)          AS total_revenue,
      COUNT(CASE WHEN paid_at IS NOT NULL
        AND paid_at >= NOW() - INTERVAL 24 HOUR THEN 1 END)                          AS orders_today,
      COALESCE(SUM(CASE WHEN paid_at IS NOT NULL
        AND paid_at >= NOW() - INTERVAL 24 HOUR THEN total_amount END), 0)           AS revenue_today
    FROM orders
  `);

  const [topItems] = await db.query<RowDataPacket[]>(`
    SELECT
      oi.item_name,
      SUM(oi.quantity)                       AS total_qty,
      SUM(oi.quantity * oi.item_price)       AS total_revenue
    FROM order_items oi
    JOIN orders o ON o.id = oi.order_id
    WHERE o.paid_at IS NOT NULL
    GROUP BY oi.item_name
    ORDER BY total_qty DESC
    LIMIT 10
  `);

  const [hourly] = await db.query<RowDataPacket[]>(`
    SELECT
      HOUR(paid_at) AS hour,
      COUNT(*)      AS order_count
    FROM orders
    WHERE paid_at IS NOT NULL
      AND paid_at >= NOW() - INTERVAL 7 DAY
    GROUP BY HOUR(paid_at)
    ORDER BY hour
  `);

  return { summary, topItems, hourly };
}
