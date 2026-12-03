import { Response } from 'express';
import { TipoEvento } from '@prisma/client';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middlewares/authMiddleware';

export async function registrarEventoSistema(params: {
  empresaId: string;
  origen: string;
  tipo: TipoEvento;
  codigoEvento: string;
  mensaje: string;
  latenciaMs?: number | null;
  estadoHttp?: number | null;
}) {
  try {
    await prisma.eventoSistema.create({
      data: {
        empresaId: params.empresaId,
        origen: params.origen,
        tipo: params.tipo,
        codigoEvento: params.codigoEvento,
        mensaje: params.mensaje,
        latenciaMs: params.latenciaMs ?? null,
        estadoHttp: params.estadoHttp ?? null,
      },
    });
  } catch (err) {
    console.error('Error registrando evento de sistema:', err);
  }
}

export const getMonitoreoResumen = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Usuario sin empresa asignada.' });
    return;
  }

  try {
    const t0 = performance.now();
    await prisma.$queryRaw`SELECT 1`;
    const dbLatenciaMs = Math.round(performance.now() - t0);

    const { tipo } = req.query;
    const todos = await prisma.eventoSistema.findMany({
      where: { empresaId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });

    const filtrados = tipo ? todos.filter((e) => e.tipo === tipo) : todos;

    const conteos = {
      total: todos.length,
      informativos: todos.filter((e) => e.tipo === 'INFORMATIVO').length,
      advertencias: todos.filter((e) => e.tipo === 'ADVERTENCIA').length,
      criticos: todos.filter((e) => e.tipo === 'CRITICO').length,
      pendientes: todos.filter((e) => !e.atendido && e.tipo !== 'INFORMATIVO').length,
    };

    const conLatencia = todos.filter((e) => typeof e.latenciaMs === 'number');
    const latenciaPromedioMs = conLatencia.length > 0
      ? Math.round(conLatencia.reduce((s, e) => s + (e.latenciaMs || 0), 0) / conLatencia.length)
      : dbLatenciaMs;

    const mem = process.memoryUsage();
    const telemetria = {
      estadoServicio: dbLatenciaMs < 1000 ? 'OPERATIVO' : 'DEGRADADO',
      dbLatenciaMs,
      latenciaPromedioMs,
      uptimeSeg: Math.round(process.uptime()),
      memoriaRssMb: Number((mem.rss / (1024 * 1024)).toFixed(1)),
      memoriaHeapMb: Number((mem.heapUsed / (1024 * 1024)).toFixed(1)),
      nodeVersion: process.version,
      motorBd: 'Neon PostgreSQL (us-east-1)',
    };

    res.json({
      telemetria,
      conteos,
      eventos: filtrados,
    });
  } catch (error) {
    console.error('Error en monitoreo:', error);
    res.status(500).json({ error: 'Error al obtener telemetría y eventos.' });
  }
};

export const ejecutarHealthCheckEvento = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Usuario sin empresa asignada.' });
    return;
  }

  try {
    const t0 = performance.now();
    await prisma.$queryRaw`SELECT 1`;
    const latenciaMs = Math.round(performance.now() - t0);

    const tipo: TipoEvento = latenciaMs > 1500 ? 'CRITICO' : latenciaMs > 500 ? 'ADVERTENCIA' : 'INFORMATIVO';
    const mensaje =
      tipo === 'INFORMATIVO'
        ? `Sonda de disponibilidad OK. Respuesta de Neon PostgreSQL en ${latenciaMs} ms.`
        : `Latencia elevada detectada hacia Neon PostgreSQL (${latenciaMs} ms).`;

    const evento = await prisma.eventoSistema.create({
      data: {
        empresaId,
        origen: 'Monitor /api/health',
        tipo,
        codigoEvento: tipo === 'INFORMATIVO' ? 'EVT-HEALTH-OK' : 'EVT-LATENCY-HIGH',
        mensaje,
        latenciaMs,
        estadoHttp: 200,
      },
    });

    res.status(201).json(evento);
  } catch (error) {
    console.error('Error en sonda de monitoreo:', error);
    res.status(500).json({ error: 'Falla ejecutando sonda de monitoreo.' });
  }
};

export const createEventoManual = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Usuario sin empresa asignada.' });
    return;
  }

  const { origen, tipo, codigoEvento, mensaje, latenciaMs, estadoHttp } = req.body as {
    origen?: string;
    tipo?: TipoEvento;
    codigoEvento?: string;
    mensaje?: string;
    latenciaMs?: number;
    estadoHttp?: number;
  };

  if (!origen?.trim() || !mensaje?.trim() || !tipo) {
    res.status(400).json({ error: 'Origen, tipo y mensaje son obligatorios.' });
    return;
  }

  try {
    const evento = await prisma.eventoSistema.create({
      data: {
        empresaId,
        origen: origen.trim(),
        tipo,
        codigoEvento: (codigoEvento || 'EVT-MANUAL').trim(),
        mensaje: mensaje.trim(),
        latenciaMs: latenciaMs ?? null,
        estadoHttp: estadoHttp ?? null,
      },
    });
    res.status(201).json(evento);
  } catch (error) {
    console.error('Error al crear evento:', error);
    res.status(500).json({ error: 'Error al registrar evento.' });
  }
};

export const escalarEventoAIncidente = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Usuario sin empresa asignada.' });
    return;
  }

  try {
    const evento = await prisma.eventoSistema.findUnique({ where: { id: req.params.id as string } });
    if (!evento || evento.empresaId !== empresaId) {
      res.status(404).json({ error: 'Evento no encontrado.' });
      return;
    }

    if (evento.incidenteId) {
      res.status(400).json({ error: 'Este evento ya fue escalado a un incidente.' });
      return;
    }

    const totalPrevios = await prisma.incidente.count({ where: { empresaId } });
    const codigo = `INC-${String(totalPrevios + 1).padStart(4, '0')}`;
    const esCritico = evento.tipo === 'CRITICO';

    const incidente = await prisma.incidente.create({
      data: {
        codigo,
        empresaId,
        titulo: `[Evento ${evento.codigoEvento}] Anomalía en ${evento.origen}`,
        descripcion: `${evento.mensaje}${evento.latenciaMs ? ` (Latencia medida: ${evento.latenciaMs} ms)` : ''}`,
        categoria: evento.origen,
        impacto: esCritico ? 'CRITICO' : 'ALTO',
        urgencia: esCritico ? 'INMEDIATA' : 'ALTA',
        prioridad: esCritico ? 'P1' : 'P2',
        estado: 'ABIERTO',
        nivelEscalamiento: 'N1',
        slaRespuestaMin: esCritico ? 15 : 30,
        slaResolucionMin: esCritico ? 120 : 240,
        reportadoPorId: req.user!.id,
        historial: {
          create: {
            usuarioId: req.user!.id,
            accion: 'REGISTRO',
            nivel: 'N1',
            detalle: `Incidente correlacionado automáticamente desde evento ${evento.codigoEvento}.`,
          },
        },
      },
    });

    await prisma.eventoSistema.update({
      where: { id: evento.id },
      data: { atendido: true, incidenteId: incidente.id },
    });

    res.status(201).json(incidente);
  } catch (error) {
    console.error('Error escalando evento a incidente:', error);
    res.status(500).json({ error: 'Error al correlacionar evento con incidente.' });
  }
};

export const sembrarEventosDemo = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Usuario sin empresa asignada.' });
    return;
  }

  try {
    const existentes = await prisma.eventoSistema.count({ where: { empresaId } });
    if (existentes > 0) {
      res.status(400).json({ error: 'Ya existen eventos registrados en esta empresa.' });
      return;
    }

    const ahora = Date.now();
    const min = 60 * 1000;
    const demos: Array<{
      origen: string;
      tipo: TipoEvento;
      codigoEvento: string;
      mensaje: string;
      latenciaMs: number;
      estadoHttp: number;
      haceMin: number;
      atendido?: boolean;
    }> = [
      {
        origen: 'Monitor /api/health',
        tipo: 'INFORMATIVO',
        codigoEvento: 'EVT-HEALTH-OK',
        mensaje: 'Verificación periódica de salud Express + Neon PostgreSQL exitosa.',
        latenciaMs: 185,
        estadoHttp: 200,
        haceMin: 120,
        atendido: true,
      },
      {
        origen: 'Sincronización Offline',
        tipo: 'INFORMATIVO',
        codigoEvento: 'EVT-SYNC-OK',
        mensaje: 'Sincronización de lote móvil completada (18 registros de cosecha validados).',
        latenciaMs: 240,
        estadoHttp: 200,
        haceMin: 95,
        atendido: true,
      },
      {
        origen: 'Auth JWT / Bcrypt',
        tipo: 'ADVERTENCIA',
        codigoEvento: 'EVT-AUTH-LATENCY',
        mensaje: 'Pico de concurrencia en /api/auth/login (25 usuarios simultáneos). Latencia elevada por CPU.',
        latenciaMs: 11025,
        estadoHttp: 200,
        haceMin: 60,
        atendido: false,
      },
      {
        origen: 'Base de Datos Neon',
        tipo: 'INFORMATIVO',
        codigoEvento: 'EVT-POOL-OK',
        mensaje: 'Consultas autenticadas GET /api/fundos ejecutadas a 69.77 req/s sin errores.',
        latenciaMs: 310,
        estadoHttp: 200,
        haceMin: 35,
        atendido: true,
      },
      {
        origen: 'Terminal NFC Campo',
        tipo: 'CRITICO',
        codigoEvento: 'EVT-NFC-TIMEOUT',
        mensaje: 'Umbral crítico de tiempo de respuesta superado durante carga de 100 logins concurrentes (>35s).',
        latenciaMs: 35032,
        estadoHttp: 504,
        haceMin: 15,
        atendido: false,
      },
    ];

    for (const d of demos) {
      await prisma.eventoSistema.create({
        data: {
          empresaId,
          origen: d.origen,
          tipo: d.tipo,
          codigoEvento: d.codigoEvento,
          mensaje: d.mensaje,
          latenciaMs: d.latenciaMs,
          estadoHttp: d.estadoHttp,
          atendido: d.atendido ?? false,
          createdAt: new Date(ahora - d.haceMin * min),
        },
      });
    }

    res.status(201).json({ message: '5 eventos de monitoreo sembrados correctamente.' });
  } catch (error) {
    console.error('Error sembrando eventos demo:', error);
    res.status(500).json({ error: 'Error al generar eventos demo.' });
  }
};
