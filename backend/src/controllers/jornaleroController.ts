import { Response } from 'express';
import { AuthRequest } from '../middlewares/authMiddleware';
import prisma from '../lib/prisma';

// Helper para extraer string seguro de los parámetros de Express v5
const getParam = (param: string | string[] | undefined): string | null => {
  if (!param) return null;
  if (Array.isArray(param)) return param[0] || null;
  return param;
};

// Función para normalizar y limpiar el UID de la tarjeta NFC física
// Remueve espacios accidentales y estandariza a mayúsculas
const normalizarNfcUid = (rawUid: string): string => {
  return rawUid.trim().toUpperCase().replace(/\s+/g, '');
};

// @route   GET /api/jornaleros
// @desc    Obtener lista de jornaleros de la empresa (con filtros de cuadrilla, estado o búsqueda)
// @access  Privado
export const getJornaleros = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const { cuadrillaId, activo, search } = req.query;

  try {
    const whereClause: any = {
      empresaId, // Regla de oro: filtrar por empresaId
    };

    if (activo !== undefined) {
      whereClause.activo = activo === 'true';
    }

    if (cuadrillaId && typeof cuadrillaId === 'string') {
      whereClause.cuadrillaId = cuadrillaId;
    }

    if (search && typeof search === 'string') {
      const termino = search.trim();
      whereClause.OR = [
        { nombres: { contains: termino, mode: 'insensitive' } },
        { apellidos: { contains: termino, mode: 'insensitive' } },
        { dni: { contains: termino } },
        { nfcUid: { contains: termino, mode: 'insensitive' } },
      ];
    }

    const jornaleros = await prisma.jornalero.findMany({
      where: whereClause,
      include: {
        cuadrilla: {
          select: {
            id: true,
            nombre: true,
            capataz: {
              select: {
                id: true,
                nombre: true,
                apellidos: true,
              },
            },
          },
        },
        _count: {
          select: { cosechas: true },
        },
      },
      orderBy: [
        { apellidos: 'asc' },
        { nombres: 'asc' },
      ],
    });

    res.json(jornaleros);
  } catch (error) {
    console.error('Error al obtener jornaleros:', error);
    res.status(500).json({ error: 'Error del servidor al obtener la lista de jornaleros.' });
  }
};

// @route   GET /api/jornaleros/nfc/:nfcUid
// @desc    Buscar un jornalero por el código físico de su tarjeta NFC (para lectores de campo)
// @access  Privado
export const getJornaleroByNfc = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const nfcUidRaw = getParam(req.params.nfcUid);
  if (!nfcUidRaw || !nfcUidRaw.trim()) {
    res.status(400).json({ error: 'El código NFC UID es requerido.' });
    return;
  }

  const nfcNormalizado = normalizarNfcUid(nfcUidRaw);

  try {
    const jornalero = await prisma.jornalero.findFirst({
      where: {
        nfcUid: nfcNormalizado,
        empresaId, // Regla de oro
      },
      include: {
        cuadrilla: {
          select: {
            id: true,
            nombre: true,
            capataz: {
              select: {
                id: true,
                nombre: true,
                apellidos: true,
              },
            },
          },
        },
      },
    });

    if (!jornalero) {
      res.status(404).json({
        error: `No se encontró ningún jornalero con el NFC UID '${nfcNormalizado}' en su empresa.`,
      });
      return;
    }

    res.json(jornalero);
  } catch (error) {
    console.error('Error al buscar jornalero por NFC:', error);
    res.status(500).json({ error: 'Error del servidor al buscar jornalero por NFC UID.' });
  }
};

// @route   GET /api/jornaleros/:id
// @desc    Obtener un jornalero por su ID
// @access  Privado
export const getJornaleroById = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const id = getParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID de jornalero no proporcionado.' });
    return;
  }

  try {
    const jornalero = await prisma.jornalero.findFirst({
      where: {
        id,
        empresaId, // Regla de oro
      },
      include: {
        cuadrilla: {
          select: {
            id: true,
            nombre: true,
            capataz: {
              select: {
                id: true,
                nombre: true,
                apellidos: true,
              },
            },
          },
        },
        _count: {
          select: { cosechas: true },
        },
      },
    });

    if (!jornalero) {
      res.status(404).json({ error: 'Jornalero no encontrado o no pertenece a su empresa.' });
      return;
    }

    res.json(jornalero);
  } catch (error) {
    console.error('Error al obtener jornalero:', error);
    res.status(500).json({ error: 'Error del servidor al obtener el jornalero.' });
  }
};

// @route   POST /api/jornaleros
// @desc    Crear un nuevo jornalero y registrar el UID de su tarjeta NFC física
// @access  Privado (ADMINISTRADOR)
export const createJornalero = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const { nfcUid, dni, nombres, apellidos, cuadrillaId, activo } = req.body;

  // Validaciones de campos obligatorios
  if (!nfcUid || typeof nfcUid !== 'string' || !nfcUid.trim()) {
    res.status(400).json({ error: 'El código NFC UID físico de la tarjeta es obligatorio.' });
    return;
  }

  if (!dni || typeof dni !== 'string' || !dni.trim()) {
    res.status(400).json({ error: 'El DNI del jornalero es obligatorio.' });
    return;
  }

  const dniLimpio = dni.trim();
  if (!/^\d{8}$/.test(dniLimpio)) {
    res.status(400).json({ error: 'El DNI debe contener exactamente 8 dígitos numéricos.' });
    return;
  }

  if (!nombres || typeof nombres !== 'string' || !nombres.trim()) {
    res.status(400).json({ error: 'Los nombres del jornalero son obligatorios.' });
    return;
  }

  if (!apellidos || typeof apellidos !== 'string' || !apellidos.trim()) {
    res.status(400).json({ error: 'Los apellidos del jornalero son obligatorios.' });
    return;
  }

  const nfcNormalizado = normalizarNfcUid(nfcUid);

  try {
    // 1. Validar que la tarjeta NFC física no esté asignada en el sistema
    const nfcExistente = await prisma.jornalero.findUnique({
      where: { nfcUid: nfcNormalizado },
      include: {
        empresa: {
          select: { razonSocial: true },
        },
      },
    });

    if (nfcExistente) {
      const perteneceMismaEmpresa = nfcExistente.empresaId === empresaId;
      const mensaje = perteneceMismaEmpresa
        ? `La tarjeta NFC (${nfcNormalizado}) ya está asignada al jornalero ${nfcExistente.nombres} ${nfcExistente.apellidos}.`
        : `La tarjeta NFC (${nfcNormalizado}) ya está registrada en el sistema. Debe usar una tarjeta física distinta.`;
      res.status(400).json({ error: mensaje });
      return;
    }

    // 2. Validar que el DNI no esté duplicado en esta empresa
    const dniExistente = await prisma.jornalero.findFirst({
      where: {
        empresaId, // Regla de oro
        dni: dniLimpio,
      },
    });

    if (dniExistente) {
      res.status(400).json({
        error: `El DNI ${dniLimpio} ya se encuentra registrado para el jornalero ${dniExistente.nombres} ${dniExistente.apellidos} en su empresa.`,
      });
      return;
    }

    // 3. Si se proporciona cuadrillaId, validar que pertenezca a la empresa
    let cuadrillaValidaId: string | null = null;
    if (cuadrillaId && typeof cuadrillaId === 'string' && cuadrillaId.trim() !== '') {
      const cuadrilla = await prisma.cuadrilla.findFirst({
        where: {
          id: cuadrillaId.trim(),
          empresaId, // Regla de oro
          activo: true,
        },
      });

      if (!cuadrilla) {
        res.status(400).json({
          error: 'La cuadrilla seleccionada no existe, no está activa o no pertenece a su empresa.',
        });
        return;
      }
      cuadrillaValidaId = cuadrilla.id;
    }

    // 4. Crear el jornalero
    const nuevoJornalero = await prisma.jornalero.create({
      data: {
        empresaId, // Regla de oro
        nfcUid: nfcNormalizado,
        dni: dniLimpio,
        nombres: nombres.trim(),
        apellidos: apellidos.trim(),
        cuadrillaId: cuadrillaValidaId,
        activo: activo !== undefined ? Boolean(activo) : true,
      },
      include: {
        cuadrilla: {
          select: {
            id: true,
            nombre: true,
          },
        },
      },
    });

    res.status(201).json({
      message: 'Jornalero registrado exitosamente con tarjeta NFC asignada.',
      jornalero: nuevoJornalero,
    });
  } catch (error: any) {
    console.error('Error al crear jornalero:', error);
    if (error.code === 'P2002') {
      const target = error.meta?.target || [];
      if (target.includes('nfcUid')) {
        res.status(400).json({ error: `La tarjeta NFC (${nfcNormalizado}) ya está registrada.` });
        return;
      }
      if (target.includes('dni')) {
        res.status(400).json({ error: `El DNI ${dniLimpio} ya está registrado en su empresa.` });
        return;
      }
    }
    res.status(500).json({ error: 'Error del servidor al registrar jornalero.' });
  }
};

// @route   PUT /api/jornaleros/:id
// @desc    Actualizar datos de un jornalero (incluyendo reemplazo de tarjeta NFC o cuadrilla)
// @access  Privado (ADMINISTRADOR)
export const updateJornalero = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const id = getParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID de jornalero no proporcionado.' });
    return;
  }

  const { nfcUid, dni, nombres, apellidos, cuadrillaId, activo } = req.body;

  try {
    // 1. Verificar existencia y pertenencia a la empresa
    const jornaleroExistente = await prisma.jornalero.findFirst({
      where: {
        id,
        empresaId, // Regla de oro
      },
    });

    if (!jornaleroExistente) {
      res.status(404).json({ error: 'Jornalero no encontrado o no pertenece a su empresa.' });
      return;
    }

    const updateData: any = {};

    // 2. Si se actualiza el NFC UID, verificar que no pertenezca a otro jornalero
    if (nfcUid !== undefined) {
      if (typeof nfcUid !== 'string' || !nfcUid.trim()) {
        res.status(400).json({ error: 'El código NFC UID físico no puede estar vacío.' });
        return;
      }
      const nfcNormalizado = normalizarNfcUid(nfcUid);
      if (nfcNormalizado !== jornaleroExistente.nfcUid) {
        const nfcEnUso = await prisma.jornalero.findUnique({
          where: { nfcUid: nfcNormalizado },
        });

        if (nfcEnUso && nfcEnUso.id !== id) {
          res.status(400).json({
            error: `La tarjeta NFC (${nfcNormalizado}) ya está en uso por otro jornalero.`,
          });
          return;
        }
        updateData.nfcUid = nfcNormalizado;
      }
    }

    // 3. Si se actualiza el DNI, validar formato y unicidad en la empresa
    if (dni !== undefined) {
      const dniLimpio = String(dni).trim();
      if (!/^\d{8}$/.test(dniLimpio)) {
        res.status(400).json({ error: 'El DNI debe contener exactamente 8 dígitos numéricos.' });
        return;
      }
      if (dniLimpio !== jornaleroExistente.dni) {
        const dniEnUso = await prisma.jornalero.findFirst({
          where: {
            empresaId, // Regla de oro
            dni: dniLimpio,
            NOT: { id },
          },
        });

        if (dniEnUso) {
          res.status(400).json({
            error: `El DNI ${dniLimpio} ya está en uso por otro trabajador de su empresa.`,
          });
          return;
        }
        updateData.dni = dniLimpio;
      }
    }

    if (nombres !== undefined) {
      if (typeof nombres !== 'string' || !nombres.trim()) {
        res.status(400).json({ error: 'Los nombres no pueden estar vacíos.' });
        return;
      }
      updateData.nombres = nombres.trim();
    }

    if (apellidos !== undefined) {
      if (typeof apellidos !== 'string' || !apellidos.trim()) {
        res.status(400).json({ error: 'Los apellidos no pueden estar vacíos.' });
        return;
      }
      updateData.apellidos = apellidos.trim();
    }

    // 4. Si se actualiza cuadrillaId
    if (cuadrillaId !== undefined) {
      if (cuadrillaId === null || cuadrillaId === '') {
        updateData.cuadrillaId = null;
      } else {
        const cuadrillaValida = await prisma.cuadrilla.findFirst({
          where: {
            id: String(cuadrillaId).trim(),
            empresaId, // Regla de oro
          },
        });

        if (!cuadrillaValida) {
          res.status(400).json({
            error: 'La cuadrilla seleccionada no existe o no pertenece a su empresa.',
          });
          return;
        }
        updateData.cuadrillaId = cuadrillaValida.id;
      }
    }

    if (activo !== undefined) {
      updateData.activo = Boolean(activo);
    }

    const jornaleroActualizado = await prisma.jornalero.update({
      where: { id },
      data: updateData,
      include: {
        cuadrilla: {
          select: {
            id: true,
            nombre: true,
          },
        },
      },
    });

    res.json({
      message: 'Jornalero actualizado exitosamente.',
      jornalero: jornaleroActualizado,
    });
  } catch (error: any) {
    console.error('Error al actualizar jornalero:', error);
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Conflicto de unicidad: DNI o NFC UID ya en uso.' });
      return;
    }
    res.status(500).json({ error: 'Error del servidor al actualizar jornalero.' });
  }
};

// @route   DELETE /api/jornaleros/:id
// @desc    Eliminar un jornalero (o desactivarlo si tiene registros históricos de cosecha)
// @access  Privado (ADMINISTRADOR)
export const deleteJornalero = async (req: AuthRequest, res: Response): Promise<void> => {
  const empresaId = req.user?.empresaId;
  if (!empresaId) {
    res.status(403).json({ error: 'Acceso denegado: Usuario no está asociado a una empresa.' });
    return;
  }

  const id = getParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: 'ID de jornalero no proporcionado.' });
    return;
  }

  try {
    const jornaleroExistente = await prisma.jornalero.findFirst({
      where: {
        id,
        empresaId, // Regla de oro
      },
    });

    if (!jornaleroExistente) {
      res.status(404).json({ error: 'Jornalero no encontrado o no pertenece a su empresa.' });
      return;
    }

    // Verificar si tiene registros de cosecha asociados
    const registrosCount = await prisma.registroCosecha.count({
      where: {
        jornaleroId: id,
        empresaId, // Regla de oro
      },
    });

    if (registrosCount > 0) {
      // Tiene historial de producción: realizar baja lógica (desactivar)
      const jornaleroDesactivado = await prisma.jornalero.update({
        where: { id },
        data: { activo: false },
      });

      res.json({
        message: `El jornalero posee ${registrosCount} registros de cosecha asociados. Fue dado de baja (desactivado) para preservar la integridad del historial de campo.`,
        jornalero: jornaleroDesactivado,
        softDeleted: true,
      });
      return;
    }

    // Sin historial: eliminación física segura
    await prisma.jornalero.delete({
      where: { id },
    });

    res.json({
      message: 'Jornalero y asignación de tarjeta eliminados exitosamente.',
      softDeleted: false,
    });
  } catch (error) {
    console.error('Error al eliminar jornalero:', error);
    res.status(500).json({ error: 'Error del servidor al eliminar jornalero.' });
  }
};
