import { Router } from 'express';
import authRoutes   from './auth.routes';
import menuRoutes   from './menu.routes';
import ordersRoutes from './orders.routes';
import staffRoutes  from './staff.routes';
import adminRoutes  from './admin.routes';

const router = Router();

router.use('/auth',   authRoutes);
router.use('/menu',   menuRoutes);
router.use('/orders', ordersRoutes);
router.use('/staff',  staffRoutes);
router.use('/admin',  adminRoutes);

// Health check
router.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

export default router;
