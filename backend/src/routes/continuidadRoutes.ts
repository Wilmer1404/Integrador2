import { Router } from 'express';
import {
  getContinuidadResumen,
  ejecutarRespaldoVerificado,
  registrarSimulacroContinuidad,
  sembrarContinuidadDemo,
} from '../controllers/continuidadController';
import { protect, adminOnly } from '../middlewares/authMiddleware';

const router = Router();

router.use(protect as any);

router.get('/', getContinuidadResumen as any);
router.post('/respaldo', adminOnly as any, ejecutarRespaldoVerificado as any);
router.post('/simulacro', adminOnly as any, registrarSimulacroContinuidad as any);
router.post('/sembrar-demo', adminOnly as any, sembrarContinuidadDemo as any);

export default router;
