import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import prisma from '../lib/prisma';

// Helper para extraer string seguro de los parámetros de Express v5
const getParam = (param: string | string[] | undefined): string | null => {
  if (!param) return null;
  if (Array.isArray(param)) return param[0] || null;
  return param;
};

// @route   GET /api/sectores
// @desc    Obtener todos los sectores de la empresa del usuario
// @access  Privado (ADMINISTRADOR / CAPATAZ)
export const getSectores = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const { activo, search } = req.query;

  try {
    const whereClause: any = {
      empresaId, // Regla de oro: filtrar por empresaId
    };

    if (activo !== undefined) {
      whereClause.activo = activo === 'true';
    }

    if (search && typeof search === 'string') {
      whereClause.nombre = {
        contains: search.trim(),
        mode: 'insensitive',
      };
    }

    const sectores = await prisma.sector.findMany({
      where: whereClause,
      include: {
        _count: {
          select: { registros: true },
        },
      },
      orderBy: {
        nombre: 'asc',
      },
    });

    res.json(sectores);
  } catch (error) {
    console.error('Error al obtener sectores:', error);
    res.status(500).json({ error: 'Error del servidor al obtener sectores.' });
  }
};

// @route   GET /api/sectores/:id
// @desc    Obtener un sector por ID (verificando pertenencia a la empresa)
// @access  Privado
export const getSectorById = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const id = getParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID de sector no proporcionado.' });
    return;
  }

  try {
    const sector = await prisma.sector.findFirst({
      where: {
        id,
        empresaId, // Regla de oro
      },
      include: {
        _count: {
          select: { registros: true },
        },
      },
    });

    if (!sector) {
      res.status(404).json({ error: 'Sector no encontrado o no pertenece a su empresa.' });
      return;
    }

    res.json(sector);
  } catch (error) {
    console.error('Error al obtener sector:', error);
    res.status(500).json({ error: 'Error del servidor al obtener el sector.' });
  }
};

// @route   POST /api/sectores
// @desc    Crear un nuevo sector
// @access  Privado (ADMINISTRADOR)
export const createSector = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const { nombre, hectareas, activo } = req.body;

  if (!nombre || typeof nombre !== 'string' || !nombre.trim()) {
    res.status(400).json({ error: 'El nombre del sector es obligatorio.' });
    return;
  }

  const nombreLimpio = nombre.trim();

  try {
    // Validar si ya existe un sector con el mismo nombre en la empresa
    const existeSector = await prisma.sector.findFirst({
      where: {
        empresaId, // Regla de oro
        nombre: {
          equals: nombreLimpio,
          mode: 'insensitive',
        },
      },
    });

    if (existeSector) {
      res.status(400).json({ error: 'Ya existe un sector con este nombre en su empresa.' });
      return;
    }

    let hectareasVal: number | null = null;
    if (hectareas !== undefined && hectareas !== null && hectareas !== '') {
      hectareasVal = parseFloat(hectareas);
      if (isNaN(hectareasVal) || hectareasVal < 0) {
        res.status(400).json({ error: 'El valor de hectáreas debe ser un número válido mayor o igual a 0.' });
        return;
      }
    }

    const nuevoSector = await prisma.sector.create({
      data: {
        empresaId, // Regla de oro
        nombre: nombreLimpio,
        hectareas: hectareasVal,
        activo: activo !== undefined ? Boolean(activo) : true,
      },
    });

    res.status(201).json({
      message: 'Sector creado exitosamente.',
      sector: nuevoSector,
    });
  } catch (error: any) {
    console.error('Error al crear sector:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Ya existe un sector con este nombre en su empresa.' });
      return;
    }
    res.status(500).json({ error: 'Error del servidor al crear sector.' });
  }
};

// @route   PUT /api/sectores/:id
// @desc    Actualizar un sector existente
// @access  Privado (ADMINISTRADOR)
export const updateSector = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const id = getParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID de sector no proporcionado.' });
    return;
  }

  const { nombre, hectareas, activo } = req.body;

  try {
    // Verificar que el sector exista y pertenezca a la empresa
    const sectorExistente = await prisma.sector.findFirst({
      where: {
        id,
        empresaId, // Regla de oro
      },
    });

    if (!sectorExistente) {
      res.status(404).json({ error: 'Sector no encontrado o no pertenece a su empresa.' });
      return;
    }

    const updateData: any = {};

    if (nombre !== undefined) {
      if (typeof nombre !== 'string' || !nombre.trim()) {
        res.status(400).json({ error: 'El nombre del sector no puede estar vacío.' });
        return;
      }
      const nombreLimpio = nombre.trim();
      // Validar si el nuevo nombre colisiona con otro sector de la empresa
      const duplicado = await prisma.sector.findFirst({
        where: {
          empresaId, // Regla de oro
          nombre: {
            equals: nombreLimpio,
            mode: 'insensitive',
          },
          NOT: { id },
        },
      });

      if (duplicado) {
        res.status(400).json({ error: 'Ya existe otro sector con este nombre en su empresa.' });
        return;
      }
      updateData.nombre = nombreLimpio;
    }

    if (hectareas !== undefined) {
      if (hectareas === null || hectareas === '') {
        updateData.hectareas = null;
      } else {
        const hectareasVal = parseFloat(hectareas);
        if (isNaN(hectareasVal) || hectareasVal < 0) {
          res.status(400).json({ error: 'El valor de hectáreas debe ser un número válido mayor o igual a 0.' });
          return;
        }
        updateData.hectareas = hectareasVal;
      }
    }

    if (activo !== undefined) {
      updateData.activo = Boolean(activo);
    }

    const sectorActualizado = await prisma.sector.update({
      where: { id },
      data: updateData,
    });

    res.json({
      message: 'Sector actualizado exitosamente.',
      sector: sectorActualizado,
    });
  } catch (error: any) {
    console.error('Error al actualizar sector:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Ya existe un sector con este nombre en su empresa.' });
      return;
    }
    res.status(500).json({ error: 'Error del servidor al actualizar sector.' });
  }
};

// @route   DELETE /api/sectores/:id
// @desc    Eliminar un sector (o desactivarlo si tiene registros asociados)
// @access  Privado (ADMINISTRADOR)
export const deleteSector = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const id = getParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID de sector no proporcionado.' });
    return;
  }

  try {
    const sectorExistente = await prisma.sector.findFirst({
      where: {
        id,
        empresaId, // Regla de oro
      },
    });

    if (!sectorExistente) {
      res.status(404).json({ error: 'Sector no encontrado o no pertenece a su empresa.' });
      return;
    }

    // Verificar si tiene registros de cosecha vinculados
    const registrosCount = await prisma.registroCosecha.count({
      where: {
        sectorId: id,
        empresaId, // Regla de oro
      },
    });

    if (registrosCount > 0) {
      // Si tiene registros históricos de cosecha, desactivar para no romper integridad referencial
      const sectorDesactivado = await prisma.sector.update({
        where: { id },
        data: { activo: false },
      });

      res.json({
        message: `El sector posee ${registrosCount} registros de cosecha asociados. Fue desactivado en lugar de eliminarse físicamente para proteger el historial.`,
        sector: sectorDesactivado,
        softDeleted: true,
      });
      return;
    }

    // Si no tiene registros vinculados, eliminación física segura
    await prisma.sector.delete({
      where: { id },
    });

    res.json({
      message: 'Sector eliminado exitosamente.',
      softDeleted: false,
    });
  } catch (error) {
    console.error('Error al eliminar sector:', error);
    res.status(500).json({ error: 'Error del servidor al eliminar sector.' });
  }
};
