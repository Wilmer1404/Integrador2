import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';

// Extendemos la interfaz de Request de Express para que acepte "user"
export interface AuthRequest extends Request {
  user?: {
    id: string;
    empresaId: string | null;
    rol: string;
  };
}

export const protect = (req: AuthRequest, res: Response, next: NextFunction): void => {
  let token;

  // Verificamos si el header Authorization existe y empieza con Bearer
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      // Obtenemos el token (ej: "Bearer eyJhbG...")
      token = req.headers.authorization.split(' ')[1];

      // Verificamos el token con nuestro JWT_SECRET
      const decoded = jwt.verify(token as string, process.env.JWT_SECRET as string) as any;

      // Inyectamos el payload decodificado (id, empresaId, rol) en req.user
      req.user = {
        id: decoded.id,
        empresaId: decoded.empresaId,
        rol: decoded.rol,
      };

      next();
    } catch (error) {
      console.error('Error verificando token:', error);
      res.status(401).json({ error: 'No autorizado. Token inválido o expirado.' });
    }
  }

  if (!token) {
    res.status(401).json({ error: 'No autorizado. No se envió ningún token.' });
  }
};

// Middleware opcional para restringir rutas solo a Administradores
export const adminOnly = (req: AuthRequest, res: Response, next: NextFunction): void => {
  if (req.user && (req.user.rol === 'ADMINISTRADOR' || req.user.rol === 'SUPERADMIN')) {
    next();
  } else {
    res.status(403).json({ error: 'Prohibido. Se requieren permisos de administrador.' });
  }
};
