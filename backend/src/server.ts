import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';

// Cargar variables de entorno
dotenv.config();

const app: Application = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(express.json()); // Permite recibir payloads JSON de la app móvil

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

// Levantar el servidor
app.listen(PORT, () => {
  console.log(`🚀 Servidor ejecutándose en http://localhost:${PORT}`);
});

// Endpoint para recibir la sincronización offline
app.post('/api/cosecha/sync', async (req: Request, res: Response) => {
  const { registros } = req.body;

  if (!registros || !Array.isArray(registros)) {
    res.status(400).json({ error: 'Formato inválido. Se esperaba un array de registros.' });
    return;
  }

  try {
    // Inserción masiva (Batch Insert)
    const resultado = await prisma.registroCosecha.createMany({
      data: registros.map((registro: any) => ({
        id: registro.id, // El UUID generado en el campo por el celular
        empresaId: registro.empresaId, // <-- Añadido soporte multi-tenant
        jornaleroId: registro.jornaleroId,
        capatazId: registro.capatazId,
        sectorId: registro.sectorId,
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