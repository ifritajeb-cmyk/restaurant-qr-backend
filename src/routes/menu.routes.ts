import { Router } from 'express';
import * as menuCtrl from '../controllers/menu.controller';
import * as qrService from '../services/qr.service';
import { asyncHandler } from '../middleware/error.middleware';

const router = Router();

// Full menu (categories + items grouped)
router.get('/',              menuCtrl.getFullMenu);
router.get('/categories',    menuCtrl.getCategories);
router.get('/items/:id',     menuCtrl.getItemById);

// Table token verification (used by the customer app on load)
router.get('/tables/verify/:token', asyncHandler(async (req, res) => {
  const table = await qrService.verifyTableToken(req.params.token);
  res.json(table);
}));

// Public list of active tables (number + token so customers can select their table)
router.get('/tables', asyncHandler(async (_req, res) => {
  const { db } = await import('../config/db');
  const [rows] = await db.query(
    'SELECT number, qr_token as token FROM restaurant_tables WHERE is_active = 1 ORDER BY number ASC',
  );
  res.json(rows);
}));

export default router;
