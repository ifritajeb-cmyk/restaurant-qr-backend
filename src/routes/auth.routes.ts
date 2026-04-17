import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware';
import * as authCtrl from '../controllers/auth.controller';

const router = Router();

router.post('/login',  authCtrl.login);
router.post('/logout', authenticate, authCtrl.logout);
router.get('/me',      authenticate, authCtrl.me);

export default router;
