import { Router } from 'express';
import { 
  getFundos, createFundo, updateFundo, deleteFundo,
  createLote, updateLote, deleteLote 
} from '../controllers/fundoController';
import { protect, adminOnly } from '../middlewares/authMiddleware';

const router = Router();

// Todas las rutas requieren estar autenticado
router.use(protect as any);

router.get('/', getFundos as any);
router.post('/', adminOnly as any, createFundo as any);
router.put('/:id', adminOnly as any, updateFundo as any);
router.delete('/:id', adminOnly as any, deleteFundo as any);

// Sub-rutas para lotes
router.post('/:fundoId/lotes', adminOnly as any, createLote as any);
router.put('/:fundoId/lotes/:id', adminOnly as any, updateLote as any);
router.delete('/:fundoId/lotes/:id', adminOnly as any, deleteLote as any);

export default router;
