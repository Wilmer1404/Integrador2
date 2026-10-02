import { Router } from 'express';
import {
  getJornaleros,
  getJornaleroByNfc,
  getJornaleroById,
  createJornalero,
  updateJornalero,
  deleteJornalero,
} from '../controllers/jornaleroController';
import { protect, adminOnly } from '../middlewares/authMiddleware';

const router = Router();

// Todas las rutas requieren autenticación
router.use(protect as any);

// Búsqueda por NFC físico para lectores o dispositivos de campo (debe ir antes de /:id)
router.get('/nfc/:nfcUid', getJornaleroByNfc as any);

router.get('/', getJornaleros as any);
router.get('/:id', getJornaleroById as any);

// Operaciones de gestión restringidas a administradores
router.post('/', adminOnly as any, createJornalero as any);
router.put('/:id', adminOnly as any, updateJornalero as any);
router.delete('/:id', adminOnly as any, deleteJornalero as any);

export default router;
