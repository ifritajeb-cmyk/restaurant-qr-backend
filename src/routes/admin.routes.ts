import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import * as adminCtrl from '../controllers/admin.controller';

const router = Router();

// All admin routes require admin role
router.use(authenticate, requireRole('admin'));

// ── Menu — Categories ─────────────────────────────────────────────────────────
router.get('/categories',         adminCtrl.listCategories);
router.post('/categories',        adminCtrl.createCategory);
router.put('/categories/:id',     adminCtrl.updateCategory);
router.delete('/categories/:id',  adminCtrl.deleteCategory);

// ── Menu — Items ──────────────────────────────────────────────────────────────
router.get('/items',              adminCtrl.listItems);
router.post('/items',             adminCtrl.createItem);
router.put('/items/:id',          adminCtrl.updateItem);
router.patch('/items/:id/toggle', adminCtrl.toggleItemAvailability);
router.delete('/items/:id',       adminCtrl.deleteItem);

// ── Tables ────────────────────────────────────────────────────────────────────
router.get('/tables',             adminCtrl.listTables);
router.post('/tables',            adminCtrl.createTable);
router.post('/tables/:id/qr',     adminCtrl.regenerateQR);
router.delete('/tables/:id',      adminCtrl.deleteTable);

// ── Orders ────────────────────────────────────────────────────────────────────
router.get('/orders',             adminCtrl.listOrders);
router.get('/orders/:id',         adminCtrl.getOrder);

// ── Staff ─────────────────────────────────────────────────────────────────────
router.get('/staff',              adminCtrl.listStaff);
router.post('/staff',             adminCtrl.createStaff);
router.patch('/staff/:id/toggle', adminCtrl.toggleStaff);
router.delete('/staff/:id',       adminCtrl.deleteStaff);

// ── Analytics ─────────────────────────────────────────────────────────────────
router.get('/analytics',          adminCtrl.getAnalytics);

export default router;
