import { Router } from 'express';
import { authenticate, requireRole } from '../middleware/auth.middleware';
import * as staffCtrl from '../controllers/staff.controller';

const router = Router();

// All staff routes require authentication (server or kitchen or admin)
router.use(authenticate, requireRole('server', 'kitchen', 'admin'));

router.get('/orders',                  staffCtrl.getActiveOrders);
router.get('/orders/history',          staffCtrl.getOrderHistory);
router.patch('/orders/:id/status',     staffCtrl.updateOrderStatus);
router.patch('/orders/:id/pay',        staffCtrl.markOrderPaid);

export default router;
