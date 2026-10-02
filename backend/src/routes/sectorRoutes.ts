import { Router } from 'express';
import {
  getSectores,
  getSectorById,
  createSector,
  updateSector,
  deleteSector,
} from '../controllers/sectorController';
import { protect, adminOnly } from '../middlewares/authMiddleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(protect as any);

router.get('/', getSectores as any);
router.get('/:id', getSectorById as any);

// Operaciones de modificación restringidas a administradores
router.post('/', adminOnly as any, createSector as any);
router.put('/:id', adminOnly as any, updateSector as any);
router.delete('/:id', adminOnly as any, deleteSector as any);

export default router;
