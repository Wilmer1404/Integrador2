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
import monitoreoRoutes from './routes/monitoreoRoutes';
import continuidadRoutes from './routes/continuidadRoutes';
import { registrarEventoSistema } from './controllers/monitoreoController';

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
app.use('/api/monitoreo', monitoreoRoutes);
app.use('/api/continuidad', continuidadRoutes);

// Endpoint para recibir la sincronización offline (PROTEGIDO)
app.post('/api/cosecha/sync', protect as any, async (req: AuthRequest, res: Response): Promise<void> => {
  const { registros } = req.body;
  const user = req.user;

  if (!registros || !Array.isArray(registros)) {
    res.status(400).json({ error: 'Formato inválido. Se esperaba un array de registros.' });
    return;
  }

  if (registros.length === 0) {
    res.status(400).json({ error: 'El lote de sincronización está vacío. Envíe al menos un registro.' });
    return;
  }

  if (!user || !user.empresaId) {
    res.status(403).json({ error: 'Usuario no pertenece a una empresa válida.' });
    return;
  }

  interface RegistroValidado {
    id: string;
    jornaleroId: string;
    loteId: string;
    cantidadJabas: number;
    fechaHoraLectura: Date;
  }

  const registrosValidados: RegistroValidado[] = [];
  const erroresValidacion: string[] = [];

  registros.forEach((registro: any, index: number) => {
    if (!registro || typeof registro !== 'object') {
      erroresValidacion.push(`Registro[${index}]: formato inválido (se esperaba un objeto).`);
      return;
    }

    const camposInvalidos: string[] = [];

    const id = typeof registro.id === 'string' ? registro.id.trim() : '';
    if (!id) {
      camposInvalidos.push('id');
    }

    const jornaleroId = typeof registro.jornaleroId === 'string' ? registro.jornaleroId.trim() : '';
    if (!jornaleroId) {
      camposInvalidos.push('jornaleroId');
    }

    const rawLoteId = registro.loteId || registro.sectorId;
    const loteId = typeof rawLoteId === 'string' ? rawLoteId.trim() : '';
    if (!loteId) {
      camposInvalidos.push('loteId');
    }

    let cantidadJabas = 1;
    if (registro.cantidadJabas !== undefined && registro.cantidadJabas !== null) {
      if (
        typeof registro.cantidadJabas !== 'number' ||
        !Number.isInteger(registro.cantidadJabas) ||
        registro.cantidadJabas <= 0
      ) {
        camposInvalidos.push('cantidadJabas (debe ser un entero positivo)');
      } else {
        cantidadJabas = registro.cantidadJabas;
      }
    }

    const rawFecha = typeof registro.fechaHoraLectura === 'string' ? registro.fechaHoraLectura.trim() : '';
    const fechaParsed = rawFecha ? new Date(rawFecha) : null;
    if (!rawFecha || !fechaParsed || Number.isNaN(fechaParsed.getTime())) {
      camposInvalidos.push('fechaHoraLectura (debe ser una fecha ISO válida)');
    }

    if (camposInvalidos.length > 0) {
      erroresValidacion.push(`Registro[${index}]: campos inválidos o faltantes: ${camposInvalidos.join(', ')}`);
      return;
    }

    registrosValidados.push({
      id,
      jornaleroId,
      loteId,
      cantidadJabas,
      fechaHoraLectura: fechaParsed!,
    });
  });

  if (erroresValidacion.length > 0) {
    res.status(400).json({
      error: `Hay ${erroresValidacion.length} registro(s) inválido(s): ${erroresValidacion.join(' | ')}`,
      detalles: erroresValidacion,
    });
    return;
  }

  try {
    const empresaId = user.empresaId;
    const jornaleroIdsUnicos = Array.from(new Set(registrosValidados.map((r) => r.jornaleroId)));
    const loteIdsUnicos = Array.from(new Set(registrosValidados.map((r) => r.loteId)));

    // Validación Multi-Tenant de llaves foráneas
    const [jornalerosValidos, lotesValidos] = await Promise.all([
      prisma.jornalero.findMany({
        where: {
          id: { in: jornaleroIdsUnicos },
          empresaId,
        },
        select: { id: true },
      }),
      prisma.lote.findMany({
        where: {
          id: { in: loteIdsUnicos },
          fundo: { empresaId },
        },
        select: { id: true },
      }),
    ]);

    const jornaleroIdsSet = new Set(jornalerosValidos.map((j) => j.id));
    const jornalerosInvalidos = jornaleroIdsUnicos.filter((id) => !jornaleroIdsSet.has(id));
    if (jornalerosInvalidos.length > 0) {
      res.status(400).json({
        error: `Uno o más jornaleros no existen o no pertenecen a la empresa: ${jornalerosInvalidos.join(', ')}`,
        jornalerosInvalidos,
      });
      return;
    }

    const loteIdsSet = new Set(lotesValidos.map((l) => l.id));
    const lotesInvalidos = loteIdsUnicos.filter((id) => !loteIdsSet.has(id));
    if (lotesInvalidos.length > 0) {
      res.status(400).json({
        error: `Uno o más lotes no existen o no pertenecen a un fundo de la empresa: ${lotesInvalidos.join(', ')}`,
        lotesInvalidos,
      });
      return;
    }

    // Inserción masiva (Batch Insert)
    const resultado = await prisma.registroCosecha.createMany({
      data: registrosValidados.map((registro) => ({
        id: registro.id, // El UUID generado en el campo por el celular

        // ¡Seguridad! Tomamos la empresa y capataz del Token JWT validado, no de lo que envíe el cliente
        empresaId,
        capatazId: user.id,

        jornaleroId: registro.jornaleroId,
        loteId: registro.loteId,
        cantidadJabas: registro.cantidadJabas,
        fechaHoraLectura: registro.fechaHoraLectura,
        syncStatus: 'SINCRONIZADO',
      })),
      skipDuplicates: true, // Clave para offline: si el UUID ya existe, lo ignora y no crashea
    });

    if (resultado.count > 0) {
      void registrarEventoSistema({
        empresaId: user.empresaId!,
        origen: 'Sincronización Offline',
        tipo: 'INFORMATIVO',
        codigoEvento: 'EVT-SYNC-OK',
        mensaje: `Sincronización exitosa: ${resultado.count} registros de cosecha guardados.`,
        estadoHttp: 200,
      });
    }

    res.status(200).json({
      status: 'success',
      count: resultado.count,
      message: `Sincronización exitosa. ${resultado.count} registros nuevos guardados.`,
    });
  } catch (error) {
    console.error('Error en sincronización:', error);
    res.status(500).json({ error: 'Error interno del servidor al procesar el lote.' });
  }
});

// Levantar el servidor en entornos tradicionales (Render / Local); en Vercel se exporta como serverless
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`);
  });
}

export default app;