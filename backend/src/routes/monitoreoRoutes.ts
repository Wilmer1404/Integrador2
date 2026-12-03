import { Router } from 'express';
import {
  getMonitoreoResumen,
  ejecutarHealthCheckEvento,
  createEventoManual,
  escalarEventoAIncidente,
  sembrarEventosDemo,
} from '../controllers/monitoreoController';
import { protect, adminOnly } from '../middlewares/authMiddleware';

const router = Router();

router.use(protect as any);

router.get('/', getMonitoreoResumen as any);
router.post('/health-check', ejecutarHealthCheckEvento as any);
router.post('/eventos', createEventoManual as any);
router.post('/eventos/:id/escalar-incidente', adminOnly as any, escalarEventoAIncidente as any);
router.post('/sembrar-demo', adminOnly as any, sembrarEventosDemo as any);

export default router;
