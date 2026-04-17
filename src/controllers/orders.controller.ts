import { Request, Response } from 'express';
import { z } from 'zod';
import { asyncHandler } from '../middleware/error.middleware';
import * as ordersService from '../services/orders.service';
import { emitNewOrder } from '../socket';

const orderItemSchema = z.object({
  menuItemId: z.string().uuid(),
  quantity:   z.number().int().min(1).max(99),
  note:       z.string().max(200).optional(),
});

const placeOrderSchema = z.object({
  tableToken:   z.string().min(1),
  items:        z.array(orderItemSchema).min(1),
  customerNote: z.string().max(500).optional(),
});

export const placeOrder = asyncHandler(async (req: Request, res: Response) => {
  const input = placeOrderSchema.parse(req.body);
  const order = await ordersService.placeOrder(input);

  // Broadcast to all connected staff/kitchen in real-time
  emitNewOrder(order);

  res.status(201).json({
    orderId:  order.id,
    status:   order.status,
    total:    order.total_amount,
    tableNumber: order.table_number,
  });
});

export const trackOrder = asyncHandler(async (req: Request, res: Response) => {
  const order = await ordersService.getOrderById(req.params.id);
  // Only expose safe fields to anonymous customers
  res.json({
    id:          order.id,
    status:      order.status,
    tableNumber: order.table_number,
    total:       order.total_amount,
    items:       order.items.map(i => ({
      name:     i.item_name,
      quantity: i.quantity,
      price:    i.item_price,
      note:     i.note,
    })),
    createdAt: order.created_at,
  });
});
