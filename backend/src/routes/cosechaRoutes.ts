import { Router } from 'express';
import { getDashboardStats, sembrarCosechaDemo } from '../controllers/cosechaController';
import { protect, adminOnly } from '../middlewares/authMiddleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(protect as any);

router.get('/dashboard', getDashboardStats as any);
router.post('/sembrar-demo', adminOnly as any, sembrarCosechaDemo as any);

export default router;
