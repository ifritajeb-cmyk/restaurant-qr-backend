import { Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.middleware';
import { AuthRequest } from '../types';
import * as ordersService from '../services/orders.service';
import { emitOrderUpdated } from '../socket';

const updateStatusSchema = z.object({
  status: z.enum(['confirmed', 'preparing', 'ready', 'served', 'cancelled']),
});

export const getActiveOrders = asyncHandler(async (_req: AuthRequest, res: Response) => {
  const orders = await ordersService.getActiveOrders();
  res.json(orders);
});

export const updateOrderStatus = asyncHandler(async (req: AuthRequest, res: Response) => {
  const { status } = updateStatusSchema.parse(req.body);
  const updated = await ordersService.updateOrderStatus(req.params.id, status);

  // Broadcast update to staff + customer tracking this order
  emitOrderUpdated(updated.id, updated.status);

  res.json(updated);
});

export const markOrderPaid = asyncHandler(async (req: AuthRequest, res: Response) => {
  const updated = await ordersService.markOrderPaid(req.params.id);
  res.json(updated);
});

export const getOrderHistory = asyncHandler(async (req: AuthRequest, res: Response) => {
  const limit  = parseInt(String(req.query.limit  ?? 50),  10);
  const offset = parseInt(String(req.query.offset ?? 0),   10);
  const status = req.query.status as string | undefined;

  const result = await ordersService.getOrderHistory({ limit, offset, status });
  res.json(result);
});
