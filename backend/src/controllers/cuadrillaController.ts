import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import prisma from '../lib/prisma';

// Helper para extraer string seguro de los parámetros de Express v5
const getParam = (param: string | string[] | undefined): string | null => {
  if (!param) return null;
  if (Array.isArray(param)) return param[0] || null;
  return param;
};

// @route   GET /api/cuadrillas/capataces
// @desc    Obtener lista de usuarios con rol CAPATAZ disponibles en la empresa
// @access  Privado
export const getCapatacesDisponibles = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  try {
    const capataces = await prisma.usuario.findMany({
      where: {
        empresaId, // Regla de oro: filtrar por empresaId
        rol: 'CAPATAZ',
        activo: true,
      },
      select: {
        id: true,
        nombre: true,
        apellidos: true,
        dni: true,
        email: true,
        telefono: true,
        _count: {
          select: { cuadrillas: true },
        },
      },
      orderBy: {
        nombre: 'asc',
      },
    });

    res.json(capataces);
  } catch (error) {
    console.error('Error al obtener capataces:', error);
    res.status(500).json({ error: 'Error del servidor al obtener la lista de capataces.' });
  }
};

// @route   GET /api/cuadrillas
// @desc    Obtener todas las cuadrillas de la empresa con sus respectivos capataces
// @access  Privado
export const getCuadrillas = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const { activo, capatazId, search } = req.query;

  try {
    const whereClause: any = {
      empresaId, // Regla de oro
    };

    if (activo !== undefined) {
      whereClause.activo = activo === 'true';
    }

    if (capatazId && typeof capatazId === 'string') {
      whereClause.capatazId = capatazId;
    }

    if (search && typeof search === 'string') {
      whereClause.nombre = {
        contains: search.trim(),
        mode: 'insensitive',
      };
    }

    const cuadrillas = await prisma.cuadrilla.findMany({
      where: whereClause,
      include: {
        capataz: {
          select: {
            id: true,
            nombre: true,
            apellidos: true,
            dni: true,
            email: true,
            telefono: true,
          },
        },
        _count: {
          select: { jornaleros: true },
        },
      },
      orderBy: {
        nombre: 'asc',
      },
    });

    res.json(cuadrillas);
  } catch (error) {
    console.error('Error al obtener cuadrillas:', error);
    res.status(500).json({ error: 'Error del servidor al obtener cuadrillas.' });
  }
};

// @route   GET /api/cuadrillas/:id
// @desc    Obtener el detalle de una cuadrilla con su capataz y lista de jornaleros
// @access  Privado
export const getCuadrillaById = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const id = getParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID de cuadrilla no proporcionado.' });
    return;
  }

  try {
    const cuadrilla = await prisma.cuadrilla.findFirst({
      where: {
        id,
        empresaId, // Regla de oro
      },
      include: {
        capataz: {
          select: {
            id: true,
            nombre: true,
            apellidos: true,
            dni: true,
            email: true,
            telefono: true,
          },
        },
        jornaleros: {
          where: {
            activo: true,
          },
          select: {
            id: true,
            nfcUid: true,
            dni: true,
            nombres: true,
            apellidos: true,
            activo: true,
          },
          orderBy: {
            apellidos: 'asc',
          },
        },
        _count: {
          select: { jornaleros: true },
        },
      },
    });

    if (!cuadrilla) {
      res.status(404).json({ error: 'Cuadrilla no encontrada o no pertenece a su empresa.' });
      return;
    }

    res.json(cuadrilla);
  } catch (error) {
    console.error('Error al obtener cuadrilla:', error);
    res.status(500).json({ error: 'Error del servidor al obtener la cuadrilla.' });
  }
};

// @route   POST /api/cuadrillas
// @desc    Crear una cuadrilla y asignarle un capataz
// @access  Privado (ADMINISTRADOR)
export const createCuadrilla = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const { nombre, capatazId, activo } = req.body;

  if (!nombre || typeof nombre !== 'string' || !nombre.trim()) {
    res.status(400).json({ error: 'El nombre de la cuadrilla es obligatorio.' });
    return;
  }

  if (!capatazId || typeof capatazId !== 'string') {
    res.status(400).json({ error: 'Debe asignar un usuario CAPATAZ a la cuadrilla.' });
    return;
  }

  const nombreLimpio = nombre.trim();

  try {
    // 1. Validar que el capataz existe, pertenece a esta misma empresa y tiene rol CAPATAZ
    const capataz = await prisma.usuario.findFirst({
      where: {
        id: capatazId,
        empresaId, // Regla de oro
        rol: 'CAPATAZ',
        activo: true,
      },
    });

    if (!capataz) {
      res.status(400).json({
        error: 'El usuario seleccionado como capataz no existe, no está activo o no pertenece a su empresa.',
      });
      return;
    }

    // 2. Validar que el nombre no esté duplicado en la empresa
    const cuadrillaExistente = await prisma.cuadrilla.findFirst({
      where: {
        empresaId, // Regla de oro
        nombre: {
          equals: nombreLimpio,
          mode: 'insensitive',
        },
      },
    });

    if (cuadrillaExistente) {
      res.status(400).json({ error: 'Ya existe una cuadrilla con este nombre en su empresa.' });
      return;
    }

    // 3. Crear cuadrilla asignando el capataz
    const nuevaCuadrilla = await prisma.cuadrilla.create({
      data: {
        empresaId, // Regla de oro
        nombre: nombreLimpio,
        capatazId,
        activo: activo !== undefined ? Boolean(activo) : true,
      },
      include: {
        capataz: {
          select: {
            id: true,
            nombre: true,
            apellidos: true,
            dni: true,
            email: true,
            telefono: true,
          },
        },
      },
    });

    res.status(201).json({
      message: 'Cuadrilla creada exitosamente con capataz asignado.',
      cuadrilla: nuevaCuadrilla,
    });
  } catch (error: any) {
    console.error('Error al crear cuadrilla:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Ya existe una cuadrilla con este nombre en su empresa.' });
      return;
    }
    res.status(500).json({ error: 'Error del servidor al crear cuadrilla.' });
  }
};

// @route   PUT /api/cuadrillas/:id
// @desc    Actualizar nombre, capataz asignado o estado de una cuadrilla
// @access  Privado (ADMINISTRADOR)
export const updateCuadrilla = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const id = getParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID de cuadrilla no proporcionado.' });
    return;
  }

  const { nombre, capatazId, activo } = req.body;

  try {
    // 1. Verificar existencia y pertenencia a la empresa
    const cuadrillaExistente = await prisma.cuadrilla.findFirst({
      where: {
        id,
        empresaId, // Regla de oro
      },
    });

    if (!cuadrillaExistente) {
      res.status(404).json({ error: 'Cuadrilla no encontrada o no pertenece a su empresa.' });
      return;
    }

    const updateData: any = {};

    // 2. Si cambia el nombre, validar duplicados en la empresa
    if (nombre !== undefined) {
      if (typeof nombre !== 'string' || !nombre.trim()) {
        res.status(400).json({ error: 'El nombre de la cuadrilla no puede estar vacío.' });
        return;
      }
      const nombreLimpio = nombre.trim();
      const duplicado = await prisma.cuadrilla.findFirst({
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
        res.status(400).json({ error: 'Ya existe otra cuadrilla con este nombre en su empresa.' });
        return;
      }
      updateData.nombre = nombreLimpio;
    }

    // 3. Si se actualiza el capataz, validar que pertenezca a la empresa
    if (capatazId !== undefined) {
      const capataz = await prisma.usuario.findFirst({
        where: {
          id: String(capatazId),
          empresaId, // Regla de oro
          rol: 'CAPATAZ',
          activo: true,
        },
      });

      if (!capataz) {
        res.status(400).json({
          error: 'El nuevo capataz seleccionado no es válido, no está activo o no pertenece a su empresa.',
        });
        return;
      }
      updateData.capatazId = String(capatazId);
    }

    if (activo !== undefined) {
      updateData.activo = Boolean(activo);
    }

    const cuadrillaActualizada = await prisma.cuadrilla.update({
      where: { id },
      data: updateData,
      include: {
        capataz: {
          select: {
            id: true,
            nombre: true,
            apellidos: true,
            dni: true,
            email: true,
            telefono: true,
          },
        },
      },
    });

    res.json({
      message: 'Cuadrilla actualizada exitosamente.',
      cuadrilla: cuadrillaActualizada,
    });
  } catch (error: any) {
    console.error('Error al actualizar cuadrilla:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Ya existe una cuadrilla con este nombre en su empresa.' });
      return;
    }
    res.status(500).json({ error: 'Error del servidor al actualizar cuadrilla.' });
  }
};

// @route   DELETE /api/cuadrillas/:id
// @desc    Eliminar una cuadrilla (desasignando sus jornaleros)
// @access  Privado (ADMINISTRADOR)
export const deleteCuadrilla = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const id = getParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID de cuadrilla no proporcionado.' });
    return;
  }

  try {
    const cuadrillaExistente = await prisma.cuadrilla.findFirst({
      where: {
        id,
        empresaId, // Regla de oro
      },
      include: {
        _count: {
          select: { jornaleros: true },
        },
      },
    });

    if (!cuadrillaExistente) {
      res.status(404).json({ error: 'Cuadrilla no encontrada o no pertenece a su empresa.' });
      return;
    }

    // Si tiene jornaleros asignados actualmente, se desasignan (cuadrillaId -> null)
    if (cuadrillaExistente._count.jornaleros > 0) {
      await prisma.jornalero.updateMany({
        where: {
          cuadrillaId: id,
          empresaId, // Regla de oro
        },
        data: {
          cuadrillaId: null,
        },
      });
    }

    await prisma.cuadrilla.delete({
      where: { id },
    });

    res.json({
      message: `Cuadrilla eliminada exitosamente. Se desvincularon ${cuadrillaExistente._count.jornaleros} jornaleros que estaban asignados a ella.`,
    });
  } catch (error) {
    console.error('Error al eliminar cuadrilla:', error);
    res.status(500).json({ error: 'Error del servidor al eliminar cuadrilla.' });
  }
};
