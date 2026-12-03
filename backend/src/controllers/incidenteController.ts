import { Response } from 'express';
import {
  EstadoIncidente,
  ImpactoIncidente,
  NivelEscalamiento,
  PrioridadIncidente,
  UrgenciaIncidente,
} from '@prisma/client';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middlewares/authMiddleware';

const MATRIZ_PRIORIDAD: Record<ImpactoIncidente, Record<UrgenciaIncidente, PrioridadIncidente>> = {
  CRITICO: { INMEDIATA: 'P1', ALTA: 'P1', MEDIA: 'P2', BAJA: 'P3' },
  ALTO: { INMEDIATA: 'P1', ALTA: 'P2', MEDIA: 'P2', BAJA: 'P3' },
  MEDIO: { INMEDIATA: 'P2', ALTA: 'P3', MEDIA: 'P3', BAJA: 'P4' },
  BAJO: { INMEDIATA: 'P3', ALTA: 'P4', MEDIA: 'P4', BAJA: 'P4' },
};

const SLA_POR_PRIORIDAD: Record<PrioridadIncidente, { respuestaMin: number; resolucionMin: number }> = {
  P1: { respuestaMin: 15, resolucionMin: 120 },
  P2: { respuestaMin: 30, resolucionMin: 240 },
  P3: { respuestaMin: 120, resolucionMin: 1440 },
  P4: { respuestaMin: 480, resolucionMin: 4320 },
};

const SIGUIENTE_NIVEL: Record<NivelEscalamiento, NivelEscalamiento> = {
  N1: 'N2',
  N2: 'N3',
  N3: 'N3',
};

function calcularPrioridadYSla(impacto: ImpactoIncidente, urgencia: UrgenciaIncidente) {
  const prioridad = MATRIZ_PRIORIDAD[impacto]?.[urgencia] ?? 'P3';
  const sla = SLA_POR_PRIORIDAD[prioridad];
  return { prioridad, ...sla };
}

function calcularKpis(incidentes: Array<{
  prioridad: PrioridadIncidente;
  estado: EstadoIncidente;
  nivelEscalamiento: NivelEscalamiento;
  slaRespuestaMin: number;
  slaResolucionMin: number;
  createdAt: Date;
  acknowledgedAt: Date | null;
  resolvedAt: Date | null;
}>) {
  const nowMs = Date.now();
  const total = incidentes.length;

  const porPrioridad: Record<PrioridadIncidente, number> = { P1: 0, P2: 0, P3: 0, P4: 0 };
  const porEstado: Record<EstadoIncidente, number> = {
    ABIERTO: 0,
    EN_ATENCION: 0,
    ESCALADO: 0,
    RESUELTO: 0,
    CERRADO: 0,
  };
  const porNivel: Record<NivelEscalamiento, number> = { N1: 0, N2: 0, N3: 0 };

  let sumaMttaMin = 0;
  let countMtta = 0;
  let sumaMttrMin = 0;
  let countMttr = 0;
  let slaCumplidos = 0;

  for (const inc of incidentes) {
    porPrioridad[inc.prioridad]++;
    porEstado[inc.estado]++;
    porNivel[inc.nivelEscalamiento]++;

    const createdMs = inc.createdAt.getTime();
    if (inc.acknowledgedAt) {
      sumaMttaMin += Math.max(0, (inc.acknowledgedAt.getTime() - createdMs) / 60000);
      countMtta++;
    }

    if (inc.resolvedAt) {
      const resolucionMin = Math.max(0, (inc.resolvedAt.getTime() - createdMs) / 60000);
      sumaMttrMin += resolucionMin;
      countMttr++;
      if (resolucionMin <= inc.slaResolucionMin) slaCumplidos++;
    } else {
      const transcurridoMin = Math.max(0, (nowMs - createdMs) / 60000);
      if (transcurridoMin <= inc.slaResolucionMin) slaCumplidos++;
    }
  }

  return {
    total,
    activos: porEstado.ABIERTO + porEstado.EN_ATENCION + porEstado.ESCALADO,
    resueltos: porEstado.RESUELTO + porEstado.CERRADO,
    escalados: porEstado.ESCALADO,
    mttaMin: countMtta > 0 ? Number((sumaMttaMin / countMtta).toFixed(1)) : 0,
    mttrMin: countMttr > 0 ? Number((sumaMttrMin / countMttr).toFixed(1)) : 0,
    slaCumplimientoPct: total > 0 ? Number(((slaCumplidos / total) * 100).toFixed(1)) : 100,
    porPrioridad,
    porEstado,
    porNivel,
  };
}

async function obtenerIncidenteEmpresa(id: string, empresaId: string | null | undefined) {
  if (!empresaId) return null;
  const inc = await prisma.incidente.findUnique({ where: { id } });
  if (!inc || inc.empresaId !== empresaId) return null;
  return inc;
}

export const getIncidentes = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Usuario sin empresa asignada.' });
    return;
  }

  try {
    const todos = await prisma.incidente.findMany({
      where: { empresaId },
      include: {
        reportadoPor: { select: { id: true, nombre: true, apellidos: true, rol: true } },
        asignadoA: { select: { id: true, nombre: true, apellidos: true, rol: true } },
        historial: {
          include: {
            usuario: { select: { id: true, nombre: true, apellidos: true, rol: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
      orderBy: [{ createdAt: 'desc' }],
    });

    const { estado, prioridad, nivel } = req.query;
    const filtrados = todos.filter((inc) => {
      if (estado && inc.estado !== estado) return false;
      if (prioridad && inc.prioridad !== prioridad) return false;
      if (nivel && inc.nivelEscalamiento !== nivel) return false;
      return true;
    });

    res.json({
      kpis: calcularKpis(todos),
      incidentes: filtrados,
    });
  } catch (error) {
    console.error('Error al obtener incidentes:', error);
    res.status(500).json({ error: 'Error al obtener incidentes.' });
  }
};

export const createIncidente = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Usuario sin empresa asignada.' });
    return;
  }

  const { titulo, descripcion, categoria, impacto, urgencia } = req.body as {
    titulo?: string;
    descripcion?: string;
    categoria?: string;
    impacto?: ImpactoIncidente;
    urgencia?: UrgenciaIncidente;
  };

  if (!titulo?.trim() || !descripcion?.trim() || !impacto || !urgencia) {
    res.status(400).json({ error: 'Título, descripción, impacto y urgencia son obligatorios.' });
    return;
  }

  if (!MATRIZ_PRIORIDAD[impacto] || !MATRIZ_PRIORIDAD[impacto][urgencia]) {
    res.status(400).json({ error: 'Valores de impacto o urgencia inválidos.' });
    return;
  }

  try {
    const { prioridad, respuestaMin, resolucionMin } = calcularPrioridadYSla(impacto, urgencia);
    const totalPrevios = await prisma.incidente.count({ where: { empresaId } });
    const codigo = `INC-${String(totalPrevios + 1).padStart(4, '0')}`;

    const creado = await prisma.incidente.create({
      data: {
        codigo,
        empresaId,
        titulo: titulo.trim(),
        descripcion: descripcion.trim(),
        categoria: (categoria || 'Operación Campo').trim(),
        impacto,
        urgencia,
        prioridad,
        estado: 'ABIERTO',
        nivelEscalamiento: 'N1',
        slaRespuestaMin: respuestaMin,
        slaResolucionMin: resolucionMin,
        reportadoPorId: req.user!.id,
        historial: {
          create: {
            usuarioId: req.user!.id,
            accion: 'REGISTRO',
            nivel: 'N1',
            detalle: `Incidente registrado (${prioridad}: Impacto ${impacto} / Urgencia ${urgencia}). SLA objetivo: ${respuestaMin}m resp. / ${resolucionMin}m resol.`,
          },
        },
      },
      include: {
        reportadoPor: { select: { id: true, nombre: true, apellidos: true, rol: true } },
        asignadoA: { select: { id: true, nombre: true, apellidos: true, rol: true } },
        historial: {
          include: { usuario: { select: { id: true, nombre: true, apellidos: true, rol: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    res.status(201).json(creado);
  } catch (error) {
    console.error('Error al crear incidente:', error);
    res.status(500).json({ error: 'Error al registrar el incidente.' });
  }
};

export const reconocerIncidente = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const inc = await obtenerIncidenteEmpresa(req.params.id as string, req.user?.empresaId);
    if (!inc) {
      res.status(404).json({ error: 'Incidente no encontrado.' });
      return;
    }

    if (inc.estado === 'RESUELTO' || inc.estado === 'CERRADO') {
      res.status(400).json({ error: 'No se puede reconocer un incidente ya resuelto o cerrado.' });
      return;
    }

    const ahora = new Date();
    const actualizado = await prisma.incidente.update({
      where: { id: inc.id },
      data: {
        estado: inc.estado === 'ABIERTO' ? 'EN_ATENCION' : inc.estado,
        acknowledgedAt: inc.acknowledgedAt ?? ahora,
        asignadoAId: inc.asignadoAId ?? req.user!.id,
        historial: {
          create: {
            usuarioId: req.user!.id,
            accion: 'RECONOCIMIENTO',
            nivel: inc.nivelEscalamiento,
            detalle: `Incidente reconocido para atención en ${inc.nivelEscalamiento} (MTTA registrado).`,
          },
        },
      },
    });

    res.json(actualizado);
  } catch (error) {
    console.error('Error al reconocer incidente:', error);
    res.status(500).json({ error: 'Error al reconocer incidente.' });
  }
};

export const escalarIncidente = async (req: AuthRequest, res: Response): Promise<void> => {
  const { nivel, motivo } = req.body as { nivel?: NivelEscalamiento; motivo?: string };

  try {
    const inc = await obtenerIncidenteEmpresa(req.params.id as string, req.user?.empresaId);
    if (!inc) {
      res.status(404).json({ error: 'Incidente no encontrado.' });
      return;
    }

    if (inc.estado === 'RESUELTO' || inc.estado === 'CERRADO') {
      res.status(400).json({ error: 'No se puede escalar un incidente ya resuelto o cerrado.' });
      return;
    }

    const nuevoNivel = nivel && ['N1', 'N2', 'N3'].includes(nivel)
      ? nivel
      : SIGUIENTE_NIVEL[inc.nivelEscalamiento];
    const ahora = new Date();

    const actualizado = await prisma.incidente.update({
      where: { id: inc.id },
      data: {
        nivelEscalamiento: nuevoNivel,
        estado: 'ESCALADO',
        acknowledgedAt: inc.acknowledgedAt ?? ahora,
        escalatedAt: ahora,
        historial: {
          create: {
            usuarioId: req.user!.id,
            accion: 'ESCALAMIENTO',
            nivel: nuevoNivel,
            detalle: motivo?.trim()
              ? `Escalado de ${inc.nivelEscalamiento} a ${nuevoNivel}: ${motivo.trim()}`
              : `Escalado de ${inc.nivelEscalamiento} a ${nuevoNivel} por protocolo de atención.`,
          },
        },
      },
    });

    res.json(actualizado);
  } catch (error) {
    console.error('Error al escalar incidente:', error);
    res.status(500).json({ error: 'Error al escalar incidente.' });
  }
};

export const resolverIncidente = async (req: AuthRequest, res: Response): Promise<void> => {
  const { notasResolucion } = req.body as { notasResolucion?: string };

  try {
    const inc = await obtenerIncidenteEmpresa(req.params.id as string, req.user?.empresaId);
    if (!inc) {
      res.status(404).json({ error: 'Incidente no encontrado.' });
      return;
    }

    if (inc.estado === 'CERRADO') {
      res.status(400).json({ error: 'El incidente ya se encuentra cerrado.' });
      return;
    }

    const ahora = new Date();
    const nota = notasResolucion?.trim() || 'Incidente mitigado y servicio restablecido.';

    const actualizado = await prisma.incidente.update({
      where: { id: inc.id },
      data: {
        estado: 'RESUELTO',
        acknowledgedAt: inc.acknowledgedAt ?? ahora,
        resolvedAt: inc.resolvedAt ?? ahora,
        asignadoAId: inc.asignadoAId ?? req.user!.id,
        notasResolucion: nota,
        historial: {
          create: {
            usuarioId: req.user!.id,
            accion: 'RESOLUCION',
            nivel: inc.nivelEscalamiento,
            detalle: `Resuelto en ${inc.nivelEscalamiento}: ${nota}`,
          },
        },
      },
    });

    res.json(actualizado);
  } catch (error) {
    console.error('Error al resolver incidente:', error);
    res.status(500).json({ error: 'Error al resolver incidente.' });
  }
};

export const cerrarIncidente = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const inc = await obtenerIncidenteEmpresa(req.params.id as string, req.user?.empresaId);
    if (!inc) {
      res.status(404).json({ error: 'Incidente no encontrado.' });
      return;
    }

    const ahora = new Date();
    const actualizado = await prisma.incidente.update({
      where: { id: inc.id },
      data: {
        estado: 'CERRADO',
        acknowledgedAt: inc.acknowledgedAt ?? ahora,
        resolvedAt: inc.resolvedAt ?? ahora,
        closedAt: ahora,
        historial: {
          create: {
            usuarioId: req.user!.id,
            accion: 'CIERRE',
            nivel: inc.nivelEscalamiento,
            detalle: 'Incidente validado y cerrado definitivamente.',
          },
        },
      },
    });

    res.json(actualizado);
  } catch (error) {
    console.error('Error al cerrar incidente:', error);
    res.status(500).json({ error: 'Error al cerrar incidente.' });
  }
};

export const deleteIncidente = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const inc = await obtenerIncidenteEmpresa(req.params.id as string, req.user?.empresaId);
    if (!inc) {
      res.status(404).json({ error: 'Incidente no encontrado.' });
      return;
    }

    await prisma.incidente.delete({ where: { id: inc.id } });
    res.json({ message: 'Incidente eliminado correctamente.' });
  } catch (error) {
    console.error('Error al eliminar incidente:', error);
    res.status(500).json({ error: 'Error al eliminar incidente.' });
  }
};

export const sembrarIncidentesDemo = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Usuario sin empresa asignada.' });
    return;
  }

  try {
    const existentes = await prisma.incidente.count({ where: { empresaId } });
    if (existentes > 0) {
      res.status(400).json({ error: 'Ya existen incidentes registrados en esta empresa.' });
      return;
    }

    const ahora = Date.now();
    const minMs = 60 * 1000;

    const demos: Array<{
      codigo: string;
      titulo: string;
      descripcion: string;
      categoria: string;
      impacto: ImpactoIncidente;
      urgencia: UrgenciaIncidente;
      estado: EstadoIncidente;
      nivel: NivelEscalamiento;
      creadoHaceMin: number;
      reconocidoEnMin?: number;
      resueltoEnMin?: number;
      notas?: string;
    }> = [
      {
        codigo: 'INC-0001',
        titulo: 'Falla de sincronización masiva en lote Vid Red Globe',
        descripcion: 'Los terminales móviles de la Cuadrilla Los Halcones no sincronizan registros offline al servidor API.',
        categoria: 'Sincronización Offline',
        impacto: 'CRITICO',
        urgencia: 'INMEDIATA',
        estado: 'RESUELTO',
        nivel: 'N3',
        creadoHaceMin: 360,
        reconocidoEnMin: 8,
        resueltoEnMin: 74,
        notas: 'Se reinició pool de conexiones hacia Neon y se validó el lote pendiente sin pérdida de jabas.',
      },
      {
        codigo: 'INC-0002',
        titulo: 'Latencia elevada en autenticación de capataces (Render)',
        descripcion: 'Demora superior a 10 segundos al iniciar sesión al cambio de turno matutino.',
        categoria: 'Infraestructura Cloud',
        impacto: 'ALTO',
        urgencia: 'INMEDIATA',
        estado: 'ESCALADO',
        nivel: 'N3',
        creadoHaceMin: 45,
        reconocidoEnMin: 10,
      },
      {
        codigo: 'INC-0003',
        titulo: 'Tag NFC ilegible en tarjeta de jornalero',
        descripcion: 'La tarjeta asignada a Pedro Gómez presenta fallas intermitentes de lectura por desgaste físico.',
        categoria: 'Hardware NFC',
        impacto: 'MEDIO',
        urgencia: 'ALTA',
        estado: 'CERRADO',
        nivel: 'N1',
        creadoHaceMin: 900,
        reconocidoEnMin: 18,
        resueltoEnMin: 95,
        notas: 'Se reasignó nuevo chip NFC al jornalero desde el panel administrativo.',
      },
      {
        codigo: 'INC-0004',
        titulo: 'Discrepancia de conteo de jabas en reporte PDF/Dashboard',
        descripcion: 'El total visualizado en tablero difiere en 4 jabas respecto a la hoja manual del fundo norte.',
        categoria: 'Base de Datos',
        impacto: 'ALTO',
        urgencia: 'MEDIA',
        estado: 'EN_ATENCION',
        nivel: 'N2',
        creadoHaceMin: 90,
        reconocidoEnMin: 14,
      },
      {
        codigo: 'INC-0005',
        titulo: 'Bloqueo de cuenta de capataz por intentos fallidos',
        descripcion: 'Capataz de turno tarde solicita restablecimiento de credenciales para acceder al escáner.',
        categoria: 'Accesos y Seguridad',
        impacto: 'MEDIO',
        urgencia: 'MEDIA',
        estado: 'RESUELTO',
        nivel: 'N1',
        creadoHaceMin: 500,
        reconocidoEnMin: 22,
        resueltoEnMin: 55,
        notas: 'Contraseña actualizada y acceso móvil verificado.',
      },
      {
        codigo: 'INC-0006',
        titulo: 'Solicitud de ajuste menor en etiqueta de lote B',
        descripcion: 'Actualizar nomenclatura visual del sector sur en reportes históricos.',
        categoria: 'Configuración',
        impacto: 'BAJO',
        urgencia: 'BAJA',
        estado: 'ABIERTO',
        nivel: 'N1',
        creadoHaceMin: 30,
      },
    ];

    for (const d of demos) {
      const { prioridad, respuestaMin, resolucionMin } = calcularPrioridadYSla(d.impacto, d.urgencia);
      const createdAt = new Date(ahora - d.creadoHaceMin * minMs);
      const acknowledgedAt = d.reconocidoEnMin !== undefined ? new Date(createdAt.getTime() + d.reconocidoEnMin * minMs) : null;
      const resolvedAt = d.resueltoEnMin !== undefined ? new Date(createdAt.getTime() + d.resueltoEnMin * minMs) : null;

      await prisma.incidente.create({
        data: {
          codigo: d.codigo,
          empresaId,
          titulo: d.titulo,
          descripcion: d.descripcion,
          categoria: d.categoria,
          impacto: d.impacto,
          urgencia: d.urgencia,
          prioridad,
          estado: d.estado,
          nivelEscalamiento: d.nivel,
          slaRespuestaMin: respuestaMin,
          slaResolucionMin: resolucionMin,
          reportadoPorId: req.user!.id,
          asignadoAId: acknowledgedAt ? req.user!.id : null,
          notasResolucion: d.notas ?? null,
          createdAt,
          acknowledgedAt,
          escalatedAt: d.nivel !== 'N1' ? (acknowledgedAt ?? createdAt) : null,
          resolvedAt,
          closedAt: d.estado === 'CERRADO' ? resolvedAt : null,
          historial: {
            create: [
              {
                usuarioId: req.user!.id,
                accion: 'REGISTRO',
                nivel: 'N1',
                detalle: `Incidente registrado (${prioridad}).`,
                createdAt,
              },
              ...(acknowledgedAt
                ? [{
                    usuarioId: req.user!.id,
                    accion: 'RECONOCIMIENTO',
                    nivel: 'N1' as NivelEscalamiento,
                    detalle: `Atención iniciada en ${d.reconocidoEnMin} min.`,
                    createdAt: acknowledgedAt,
                  }]
                : []),
              ...(d.nivel !== 'N1'
                ? [{
                    usuarioId: req.user!.id,
                    accion: 'ESCALAMIENTO',
                    nivel: d.nivel,
                    detalle: `Escalado a ${d.nivel} según flujo de soporte.`,
                    createdAt: new Date((acknowledgedAt ?? createdAt).getTime() + 5 * minMs),
                  }]
                : []),
              ...(resolvedAt
                ? [{
                    usuarioId: req.user!.id,
                    accion: 'RESOLUCION',
                    nivel: d.nivel,
                    detalle: d.notas || 'Incidente resuelto.',
                    createdAt: resolvedAt,
                  }]
                : []),
            ],
          },
        },
      });
    }

    res.status(201).json({ message: '6 incidentes demo generados correctamente.' });
  } catch (error) {
    console.error('Error al sembrar incidentes demo:', error);
    res.status(500).json({ error: 'Error al generar incidentes demo.' });
  }
};
