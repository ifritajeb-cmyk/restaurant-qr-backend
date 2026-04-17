import { Request, Response } from 'express';
import { asyncHandler } from '../middleware/error.middleware';
import * as menuService from '../services/menu.service';

export const getFullMenu = asyncHandler(async (_req: Request, res: Response) => {
  const menu = await menuService.getFullMenu();
  res.json(menu);
});

export const getCategories = asyncHandler(async (_req: Request, res: Response) => {
  const categories = await menuService.getCategories();
  res.json(categories);
});

export const getItemById = asyncHandler(async (req: Request, res: Response) => {
  const item = await menuService.getItemById(req.params.id);
  res.json(item);
});
