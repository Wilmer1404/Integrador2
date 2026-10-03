import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import prisma from '../lib/prisma';

// @route   GET /api/cosecha/dashboard
// @desc    Obtener métricas agregadas y registros para el Tablero Gerencial
// @access  Privado (ADMINISTRADOR / CAPATAZ)
export const getDashboardStats = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const { fechaInicio, fechaFin } = req.query;

  try {
    const whereRegistros: any = {
      empresaId, // Regla de oro
    };

    if (fechaInicio || fechaFin) {
      whereRegistros.fechaHoraLectura = {};
      if (fechaInicio && typeof fechaInicio === 'string') {
        whereRegistros.fechaHoraLectura.gte = new Date(fechaInicio);
      }
      if (fechaFin && typeof fechaFin === 'string') {
        whereRegistros.fechaHoraLectura.lte = new Date(fechaFin);
      }
    }

    // 1. Obtener registros de cosecha con sus relaciones
    const registros = await prisma.registroCosecha.findMany({
      where: whereRegistros,
      include: {
        lote: {
          select: { id: true, nombre: true, fundo: { select: { nombre: true } } },
        },
        capataz: {
          select: { id: true, nombre: true, apellidos: true },
        },
        jornalero: {
          select: {
            id: true,
            nombres: true,
            apellidos: true,
            dni: true,
            cuadrilla: {
              select: { id: true, nombre: true },
            },
          },
        },
      },
      orderBy: {
        fechaHoraLectura: 'desc',
      },
    });

    // 2. Conteo de entidades activas para KPIs
    const [totalFundos, totalLotes, totalCuadrillas, totalJornaleros] = await Promise.all([
      prisma.fundo.count({ where: { empresaId, activo: true } }),
      prisma.lote.count({ where: { fundo: { empresaId }, activo: true } }),
      prisma.cuadrilla.count({ where: { empresaId, activo: true } }),
      prisma.jornalero.count({ where: { empresaId, activo: true } }),
    ]);

    // 3. Procesar datos para gráficos
    let totalJabas = 0;
    const jabasPorDiaMap: Record<string, number> = {};
    const jabasPorSectorMap: Record<string, number> = {};
    const jabasPorCuadrillaMap: Record<string, number> = {};

    for (const reg of registros) {
      const cant = reg.cantidadJabas || 1;
      totalJabas += cant;

      // Por día (formato YYYY-MM-DD local)
      const diaKey = new Date(reg.fechaHoraLectura).toISOString().split('T')[0] || 'Desconocido';
      jabasPorDiaMap[diaKey] = (jabasPorDiaMap[diaKey] || 0) + cant;

      // Por lugar (Fundo / Lote)
      const sectorNombre = reg.lote ? `${reg.lote.fundo.nombre} / ${reg.lote.nombre}` : 'Sin asignar';
      jabasPorSectorMap[sectorNombre] = (jabasPorSectorMap[sectorNombre] || 0) + cant;

      // Por cuadrilla
      const cuadrillaNombre = reg.jornalero?.cuadrilla?.nombre || 'Sin cuadrilla asignada';
      jabasPorCuadrillaMap[cuadrillaNombre] = (jabasPorCuadrillaMap[cuadrillaNombre] || 0) + cant;
    }

    // Formatear arreglos para Chart.js / Recharts
    const jabasPorDia = Object.entries(jabasPorDiaMap)
      .map(([fecha, jabas]) => ({ fecha, jabas }))
      .sort((a, b) => a.fecha.localeCompare(b.fecha));

    const jabasPorSector = Object.entries(jabasPorSectorMap)
      .map(([sector, jabas]) => ({ sector, jabas }))
      .sort((a, b) => b.jabas - a.jabas);

    const jabasPorCuadrilla = Object.entries(jabasPorCuadrillaMap)
      .map(([cuadrilla, jabas]) => ({ cuadrilla, jabas }))
      .sort((a, b) => b.jabas - a.jabas);

    res.json({
      resumen: {
        totalJabas,
        totalRegistros: registros.length,
        totalFundos,
        totalLotes,
        totalSectores: totalFundos, // alias por compatibilidad del dashboard
        totalCuadrillas,
        totalJornaleros,
      },
      jabasPorDia,
      jabasPorSector,
      jabasPorCuadrilla,
      ultimosRegistros: registros.slice(0, 10), // Últimos 10 para vista rápida en tabla
    });
  } catch (error) {
    console.error('Error al generar estadísticas de cosecha:', error);
    res.status(500).json({ error: 'Error del servidor al obtener el resumen del dashboard.' });
  }
};

// @route   POST /api/cosecha/sembrar-demo
// @desc    Generar datos de simulación de cosecha para ver los gráficos inmediatamente
// @access  Privado (ADMINISTRADOR)
export const sembrarCosechaDemo = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  const usuarioId = req.user?.id;

  if (!empresaId || !usuarioId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no válido.' });
    return;
  }

  try {
    // Buscar fundos, lotes y jornaleros existentes
    const lotes = await prisma.lote.findMany({ where: { fundo: { empresaId }, activo: true } });
    const jornaleros = await prisma.jornalero.findMany({ where: { empresaId, activo: true } });

    if (lotes.length === 0 || jornaleros.length === 0) {
      res.status(400).json({
        error: 'Debe tener al menos un lote y un jornalero registrados para generar datos de cosecha.',
      });
      return;
    }

    const { randomUUID } = await import('crypto');

    // Generar registros en los últimos 7 días
    const nuevosRegistros = [];
    const hoy = new Date();

    for (let d = 6; d >= 0; d--) {
      const fechaBase = new Date(hoy);
      fechaBase.setDate(hoy.getDate() - d);

      // Entre 3 y 8 registros por día
      const numRegistros = Math.floor(Math.random() * 6) + 3;
      for (let i = 0; i < numRegistros; i++) {
        const lote = lotes[Math.floor(Math.random() * lotes.length)]!;
        const jornalero = jornaleros[Math.floor(Math.random() * jornaleros.length)]!;
        const horaAleatoria = new Date(fechaBase);
        horaAleatoria.setHours(7 + Math.floor(Math.random() * 9), Math.floor(Math.random() * 60));

        nuevosRegistros.push({
          id: randomUUID(),
          empresaId, // Regla de oro
          capatazId: usuarioId,
          loteId: lote.id,
          cuadrillaId: jornalero.cuadrillaId || 'SIN-CUADRILLA', // Añadido cuadrillaId para cumplir esquema
          jornaleroId: jornalero.id,
          cantidadJabas: Math.floor(Math.random() * 4) + 1, // 1 a 4 jabas por lectura
          fechaHoraLectura: horaAleatoria,
          syncStatus: 'SINCRONIZADO' as const,
        });
      }
    }

    await prisma.registroCosecha.createMany({
      data: nuevosRegistros,
      skipDuplicates: true,
    });

    res.status(201).json({
      message: `Se crearon ${nuevosRegistros.length} lecturas de cosecha de prueba exitosamente.`,
    });
  } catch (error) {
    console.error('Error al sembrar datos demo:', error);
    res.status(500).json({ error: 'Error del servidor al sembrar datos demo.' });
  }
};
