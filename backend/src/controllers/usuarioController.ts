import { Response } from 'express';
import bcrypt from 'bcryptjs';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middlewares/authMiddleware';

export const getUsuarios = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const usuarios = await prisma.usuario.findMany({
      where: {
        empresaId: req.user!.empresaId as string,
        rol: { in: ['CAPATAZ', 'ADMINISTRADOR'] },
      },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        nombre: true,
        apellidos: true,
        dni: true,
        email: true,
        telefono: true,
        activo: true,
        createdAt: true,
        _count: {
          select: { cuadrillas: true }
        }
      }
    });
    res.json(usuarios);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener usuarios.' });
  }
};

export const updateUsuario = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { nombre, apellidos, dni, telefono, activo, password, rol } = req.body;

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: id as string }
    });

    if (!usuario || usuario.empresaId !== req.user!.empresaId) {
      res.status(404).json({ error: 'Usuario no encontrado.' });
      return;
    }

    if (telefono) {
      const telDuplicado = await prisma.usuario.findFirst({
        where: { telefono, empresaId: req.user!.empresaId as string, id: { not: id as string } }
      });
      if (telDuplicado) {
        res.status(400).json({ error: 'El número de teléfono ya está en uso por otro usuario.' });
        return;
      }
    }

    const updateData: any = { nombre, apellidos, dni, telefono, activo };
    if (rol) updateData.rol = rol;

    if (password) {
      const salt = await bcrypt.genSalt(10);
      updateData.passwordHash = await bcrypt.hash(password, salt);
    }

    const updatedUser = await prisma.usuario.update({
      where: { id: id as string },
      data: updateData
    });

    res.json(updatedUser);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'El DNI ya está en uso por otro usuario.' });
    } else {
      res.status(500).json({ error: 'Error al actualizar el usuario.' });
    }
  }
};

export const deleteUsuario = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  try {
    const usuario = await prisma.usuario.findUnique({
      where: { id: id as string }
    });

    if (!usuario || usuario.empresaId !== req.user!.empresaId) {
      res.status(404).json({ error: 'Usuario no encontrado.' });
      return;
    }

    const countCuadrillas = await prisma.cuadrilla.count({ where: { capatazId: id as string } });
    const countRegistros = await prisma.registroCosecha.count({ where: { capatazId: id as string } });

    if (countCuadrillas > 0 || countRegistros > 0) {
      // Soft delete si tiene relaciones
      await prisma.usuario.update({
        where: { id: id as string },
        data: { activo: false }
      });
      res.json({ message: 'Usuario desactivado exitosamente (tiene registros dependientes).' });
    } else {
      // Hard delete
      await prisma.usuario.delete({ where: { id: id as string } });
      res.json({ message: 'Usuario eliminado exitosamente.' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar el usuario.' });
  }
};
