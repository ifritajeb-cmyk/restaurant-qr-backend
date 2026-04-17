import { Router } from 'express';
import * as ordersCtrl from '../controllers/orders.controller';

const router = Router();

// Public — no auth required
router.post('/',    ordersCtrl.placeOrder);
router.get('/:id',  ordersCtrl.trackOrder);

export default router;
