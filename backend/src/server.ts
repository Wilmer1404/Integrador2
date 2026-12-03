import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import prisma from './lib/prisma';

import { loginUser, registerUser, registerCompany } from './controllers/authController';
import { protect, AuthRequest } from './middlewares/authMiddleware';

import fundoRoutes from './routes/fundoRoutes';
import cuadrillaRoutes from './routes/cuadrillaRoutes';
import jornaleroRoutes from './routes/jornaleroRoutes';
import cosechaRoutes from './routes/cosechaRoutes';
import usuarioRoutes from './routes/usuarioRoutes';
import incidenteRoutes from './routes/incidenteRoutes';

// Cargar variables de entorno
dotenv.config();

const app: Application = express();
const PORT = process.env.PORT || 3000;

// Middlewares globales
app.use(cors());
app.use(express.json()); // Permite recibir payloads JSON de la app móvil y web

// Endpoint de prueba de salud (Healthcheck)
app.get('/api/health', async (req: Request, res: Response) => {
  try {
    // Verifica que la BD responde
    await prisma.$queryRaw`SELECT 1`;
    res.status(200).json({ status: 'ok', message: 'Servidor NFC y BD operativos' });
  } catch (error) {
    res.status(500).json({ status: 'error', message: 'Falla en conexión a BD' });
  }
});

// Rutas de Autenticación (compatibles con y sin prefijo /api)
app.post('/api/auth/login', loginUser as any);
app.post('/api/auth/register-company', registerCompany as any); // Público
app.post('/api/auth/register', protect as any, registerUser as any); // Protegido

app.post('/auth/login', loginUser as any);
app.post('/auth/register-company', registerCompany as any);
app.post('/auth/register', protect as any, registerUser as any);

// Rutas del Negocio (Multi-tenant por req.user.empresaId)
app.use('/api/fundos', fundoRoutes);
app.use('/api/cuadrillas', cuadrillaRoutes);
app.use('/api/jornaleros', jornaleroRoutes);
app.use('/api/cosecha', cosechaRoutes);
app.use('/api/usuarios', usuarioRoutes);
app.use('/api/incidentes', incidenteRoutes);

// Endpoint para recibir la sincronización offline (PROTEGIDO)
app.post('/api/cosecha/sync', protect as any, async (req: AuthRequest, res: Response): Promise<void> => {
  const { registros } = req.body;
  const user = req.user;

  if (!registros || !Array.isArray(registros)) {
    res.status(400).json({ error: 'Formato inválido. Se esperaba un array de registros.' });
    return;
  }

  if (!user || !user.empresaId) {
    res.status(403).json({ error: 'Usuario no pertenece a una empresa válida.' });
    return;
  }

  try {
    // Inserción masiva (Batch Insert)
    const resultado = await prisma.registroCosecha.createMany({
      data: registros.map((registro: any) => ({
        id: registro.id, // El UUID generado en el campo por el celular
        
        // ¡Seguridad! Tomamos la empresa y capataz del Token JWT validado, no de lo que envíe el cliente
        empresaId: user.empresaId!, 
        capatazId: user.id,

        jornaleroId: registro.jornaleroId,
        loteId: registro.sectorId || registro.loteId,
        cuadrillaId: registro.cuadrillaId,
        cantidadJabas: registro.cantidadJabas,
        fechaHoraLectura: new Date(registro.fechaHoraLectura),
        syncStatus: 'SINCRONIZADO'
      })),
      skipDuplicates: true, // Clave para offline: si el UUID ya existe, lo ignora y no crashea
    });

    res.status(200).json({
      status: 'success',
      message: `Sincronización exitosa. ${resultado.count} registros nuevos guardados.`
    });
  } catch (error) {
    console.error('Error en sincronización:', error);
    res.status(500).json({ error: 'Error interno del servidor al procesar el lote.' });
  }
});

// Levantar el servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`);
});