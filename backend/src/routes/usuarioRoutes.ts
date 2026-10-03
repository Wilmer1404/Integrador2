import { Router } from 'express';
import { getUsuarios, updateUsuario, deleteUsuario } from '../controllers/usuarioController';
import { protect, adminOnly } from '../middlewares/authMiddleware';

const router = Router();

// Todas las rutas requieren estar autenticado
router.use(protect as any);

// Solo administradores o superadmin pueden gestionar usuarios
router.use(adminOnly as any);

router.get('/', getUsuarios as any);
router.put('/:id', updateUsuario as any);
router.delete('/:id', deleteUsuario as any);

export default router;
