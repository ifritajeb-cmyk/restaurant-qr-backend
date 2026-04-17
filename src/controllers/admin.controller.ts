import { Response } from 'express';
import { z } from 'zod';
import { asyncHandler, AppError } from '../middleware/error.middleware';
import { AuthRequest } from '../types';
import * as menuService  from '../services/menu.service';
import * as qrService    from '../services/qr.service';
import * as authService  from '../services/auth.service';
import * as ordersService from '../services/orders.service';

// ─── Menu — Categories ────────────────────────────────────────────────────────

const categorySchema = z.object({
  name:        z.string().min(1).max(100),
  description: z.string().max(500).optional(),
  image_url:   z.string().url().optional(),
  sort_order:  z.number().int().min(0).optional(),
});

export const listCategories = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const categories = await menuService.getCategories(true);
  res.json(categories);
});

export const createCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = categorySchema.parse(req.body);
  const category = await menuService.createCategory(data);
  res.status(201).json(category);
});

export const updateCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = categorySchema.partial().parse(req.body);
  const category = await menuService.updateCategory(req.params.id, data);
  res.json(category);
});

export const deleteCategory = asyncHandler(async (req: AuthRequest, res: Response) => {
  await menuService.deleteCategory(req.params.id);
  res.status(204).send();
});

// ─── Menu — Items ─────────────────────────────────────────────────────────────

const itemSchema = z.object({
  category_id: z.string().uuid().optional(),
  name:        z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  price:       z.number().positive(),
  image_url:   z.string().url().optional(),
  allergens:   z.array(z.string()).optional(),
  prep_time:   z.number().int().positive().optional(),
  sort_order:  z.number().int().min(0).optional(),
});

export const listItems = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const items = await menuService.getItems({ includeUnavailable: true });
  res.json(items);
});

export const createItem = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = itemSchema.parse(req.body);
  const item = await menuService.createItem(data);
  res.status(201).json(item);
});

export const updateItem = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = itemSchema.partial().parse(req.body);
  const item = await menuService.updateItem(req.params.id, data as any);
  res.json(item);
});

export const toggleItemAvailability = asyncHandler(async (req: AuthRequest, res: Response) => {
  const item = await menuService.toggleItemAvailability(req.params.id);
  res.json(item);
});

export const deleteItem = asyncHandler(async (req: AuthRequest, res: Response) => {
  await menuService.deleteItem(req.params.id);
  res.status(204).send();
});

// ─── Tables ───────────────────────────────────────────────────────────────────

const tableSchema = z.object({
  number:   z.number().int().positive(),
  label:    z.string().max(50).optional(),
  capacity: z.number().int().positive().optional(),
});

export const listTables = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const tables = await qrService.getTables();
  res.json(tables);
});

export const createTable = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = tableSchema.parse(req.body);
  const table = await qrService.createTable(data);
  res.status(201).json(table);
});

export const regenerateQR = asyncHandler(async (req: AuthRequest, res: Response) => {
  const qrDataUrl = await qrService.generateTableQR(req.params.id);
  res.json({ qrUrl: qrDataUrl });
});

export const deleteTable = asyncHandler(async (req: AuthRequest, res: Response) => {
  await qrService.deleteTable(req.params.id);
  res.status(204).send();
});

// ─── Orders ───────────────────────────────────────────────────────────────────

export const listOrders = asyncHandler(async (req: AuthRequest, res: Response) => {
  const limit       = parseInt(String(req.query.limit       ?? 50),  10);
  const offset      = parseInt(String(req.query.offset      ?? 0),   10);
  const status      = req.query.status      as string | undefined;
  const tableNumber = req.query.table       ? parseInt(String(req.query.table), 10) : undefined;
  const date        = req.query.date        as string | undefined;

  const result = await ordersService.getOrderHistory({ limit, offset, status, tableNumber, date });
  res.json(result);
});

export const getOrder = asyncHandler(async (req: AuthRequest, res: Response) => {
  const order = await ordersService.getOrderById(req.params.id);
  res.json(order);
});

// ─── Staff management ─────────────────────────────────────────────────────────

const staffSchema = z.object({
  name:     z.string().min(1).max(100),
  email:    z.string().email(),
  password: z.string().min(8),
  role:     z.enum(['server', 'kitchen']),
});

export const listStaff = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const staff = await authService.listStaff();
  res.json(staff);
});

export const createStaff = asyncHandler(async (req: AuthRequest, res: Response) => {
  const data = staffSchema.parse(req.body);
  const user = await authService.createStaffUser(data);
  res.status(201).json(user);
});

export const toggleStaff = asyncHandler(async (req: AuthRequest, res: Response) => {
  const user = await authService.toggleStaffActive(req.params.id);
  res.json(user);
});

export const deleteStaff = asyncHandler(async (req: AuthRequest, res: Response) => {
  await authService.deleteStaff(req.params.id);
  res.status(204).send();
});

// ─── Analytics ────────────────────────────────────────────────────────────────

export const getAnalytics = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const analytics = await ordersService.getAnalyticsSummary();
  res.json(analytics);
});
