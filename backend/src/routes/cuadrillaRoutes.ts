import { Router } from 'express';
import {
  getCuadrillas,
  getCuadrillaById,
  getCapatacesDisponibles,
  createCuadrilla,
  updateCuadrilla,
  deleteCuadrilla,
} from '../controllers/cuadrillaController';
import { protect, adminOnly } from '../middlewares/authMiddleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(protect as any);

// Endpoint específico para poblar selectores de capataz (debe ir antes de /:id)
router.get('/capataces', getCapatacesDisponibles as any);

router.get('/', getCuadrillas as any);
router.get('/:id', getCuadrillaById as any);

// Operaciones de modificación restringidas a administradores
router.post('/', adminOnly as any, createCuadrilla as any);
router.put('/:id', adminOnly as any, updateCuadrilla as any);
router.delete('/:id', adminOnly as any, deleteCuadrilla as any);

export default router;
