import crypto from 'crypto';
import { RowDataPacket } from 'mysql2';
import { db } from '../config/db';
import { AppError } from '../middleware/error.middleware';

export interface CategoryRow extends RowDataPacket {
  id: string; name: string; description: string | null;
  image_url: string | null; sort_order: number;
  is_active: boolean; created_at: Date;
}

export interface MenuItemRow extends RowDataPacket {
  id: string; category_id: string | null; name: string;
  description: string | null; price: string;
  image_url: string | null; is_available: boolean;
  is_featured: boolean; allergens: string[];
  prep_time: number | null; sort_order: number;
  created_at: Date; updated_at: Date;
}

// ─── Public ───────────────────────────────────────────────────────────────────

export async function getFullMenu() {
  const [categories] = await db.query<CategoryRow[]>(
    'SELECT * FROM categories WHERE is_active = 1 ORDER BY sort_order, name',
  );
  const [items] = await db.query<MenuItemRow[]>(
    'SELECT * FROM menu_items WHERE is_available = 1 ORDER BY sort_order, name',
  );
  return { categories, items };
}

// ─── Categories ───────────────────────────────────────────────────────────────

export async function getCategories(includeInactive = false) {
  const [rows] = await db.query<CategoryRow[]>(
    `SELECT * FROM categories ${includeInactive ? '' : 'WHERE is_active = 1'}
     ORDER BY sort_order, name`,
  );
  return rows;
}

export async function createCategory(data: {
  name: string; description?: string;
  image_url?: string; sort_order?: number;
}) {
  const id = crypto.randomUUID();
  await db.execute(
    'INSERT INTO categories (id, name, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?)',
    [id, data.name, data.description ?? null, data.image_url ?? null, data.sort_order ?? 0],
  );
  const [rows] = await db.query<CategoryRow[]>('SELECT * FROM categories WHERE id = ?', [id]);
  return rows[0];
}

export async function updateCategory(
  id: string,
  data: Partial<Pick<CategoryRow, 'name' | 'description' | 'image_url' | 'sort_order' | 'is_active'>>,
) {
  const fields: string[] = [];
  const values: any[] = [];

  if (data.name        !== undefined) { fields.push('name = ?');        values.push(data.name); }
  if (data.description !== undefined) { fields.push('description = ?'); values.push(data.description); }
  if (data.image_url   !== undefined) { fields.push('image_url = ?');   values.push(data.image_url); }
  if (data.sort_order  !== undefined) { fields.push('sort_order = ?');  values.push(data.sort_order); }
  if (data.is_active   !== undefined) { fields.push('is_active = ?');   values.push(data.is_active ? 1 : 0); }

  if (!fields.length) throw new AppError(400, 'No fields to update');

  values.push(id);
  await db.execute(`UPDATE categories SET ${fields.join(', ')} WHERE id = ?`, values as any);

  const [rows] = await db.query<CategoryRow[]>('SELECT * FROM categories WHERE id = ?', [id]);
  if (!rows[0]) throw new AppError(404, 'Category not found');
  return rows[0];
}

export async function deleteCategory(id: string) {
  await db.execute('UPDATE menu_items SET category_id = NULL WHERE category_id = ?', [id]);
  const [result]: any = await db.execute('DELETE FROM categories WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw new AppError(404, 'Category not found');
}

// ─── Menu items ───────────────────────────────────────────────────────────────

export async function getItemById(id: string) {
  const [rows] = await db.query<MenuItemRow[]>('SELECT * FROM menu_items WHERE id = ?', [id]);
  if (!rows[0]) throw new AppError(404, 'Menu item not found');
  return rows[0];
}

export async function getItems(opts: { categoryId?: string; includeUnavailable?: boolean } = {}) {
  const conditions: string[] = [];
  const values: unknown[] = [];

  if (!opts.includeUnavailable) conditions.push('is_available = 1');
  if (opts.categoryId) { conditions.push('category_id = ?'); values.push(opts.categoryId); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [rows] = await db.query<MenuItemRow[]>(
    `SELECT * FROM menu_items ${where} ORDER BY sort_order, name`,
    values,
  );
  return rows;
}

export async function createItem(data: {
  category_id?: string; name: string; description?: string;
  price: number; image_url?: string; allergens?: string[];
  prep_time?: number; sort_order?: number;
}) {
  const id = crypto.randomUUID();
  await db.execute(
    `INSERT INTO menu_items
       (id, category_id, name, description, price, image_url, allergens, prep_time, sort_order)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      data.category_id ?? null,
      data.name,
      data.description ?? null,
      data.price,
      data.image_url ?? null,
      JSON.stringify(data.allergens ?? []),
      data.prep_time ?? null,
      data.sort_order ?? 0,
    ],
  );
  return getItemById(id);
}

export async function updateItem(id: string, data: Record<string, unknown>) {
  const allowed = [
    'category_id', 'name', 'description', 'price', 'image_url',
    'is_available', 'is_featured', 'allergens', 'prep_time', 'sort_order',
  ];

  const fields: string[] = [];
  const values: any[] = [];

  for (const key of allowed) {
    if (data[key] !== undefined) {
      fields.push(`${key} = ?`);
      const v = key === 'allergens' ? JSON.stringify(data[key]) : data[key];
      values.push(v);
    }
  }
  if (!fields.length) throw new AppError(400, 'No fields to update');

  fields.push('updated_at = NOW()');
  values.push(id);
  await db.execute(`UPDATE menu_items SET ${fields.join(', ')} WHERE id = ?`, values as any);
  return getItemById(id);
}

export async function toggleItemAvailability(id: string) {
  await db.execute(
    'UPDATE menu_items SET is_available = NOT is_available, updated_at = NOW() WHERE id = ?',
    [id],
  );
  return getItemById(id);
}

export async function deleteItem(id: string) {
  const [result]: any = await db.execute('DELETE FROM menu_items WHERE id = ?', [id]);
  if (result.affectedRows === 0) throw new AppError(404, 'Menu item not found');
}
