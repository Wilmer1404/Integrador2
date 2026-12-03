import { Router } from 'express';
import {
  getIncidentes,
  createIncidente,
  reconocerIncidente,
  escalarIncidente,
  resolverIncidente,
  cerrarIncidente,
  deleteIncidente,
  sembrarIncidentesDemo,
} from '../controllers/incidenteController';
import { protect, adminOnly } from '../middlewares/authMiddleware';

const router = Router();

router.use(protect as any);

router.get('/', getIncidentes as any);
router.post('/', createIncidente as any);
router.post('/sembrar-demo', adminOnly as any, sembrarIncidentesDemo as any);
router.patch('/:id/reconocer', reconocerIncidente as any);
router.patch('/:id/escalar', escalarIncidente as any);
router.patch('/:id/resolver', resolverIncidente as any);
router.patch('/:id/cerrar', adminOnly as any, cerrarIncidente as any);
router.delete('/:id', adminOnly as any, deleteIncidente as any);

export default router;
