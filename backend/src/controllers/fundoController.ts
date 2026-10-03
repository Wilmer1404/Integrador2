import { Response } from 'express';
import prisma from '../lib/prisma';
import { AuthRequest } from '../middlewares/authMiddleware';

// ================= FUNDOS =================

export const getFundos = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const fundos = await prisma.fundo.findMany({
      where: {
        empresaId: req.user!.empresaId as string,
      },
      include: {
        lotes: true,
        _count: {
          select: { lotes: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
    res.json(fundos);
  } catch (error) {
    res.status(500).json({ error: 'Error al obtener fundos.' });
  }
};

export const createFundo = async (req: AuthRequest, res: Response): Promise<void> => {
  const { nombre, activo } = req.body;

  try {
    const nuevoFundo = await prisma.fundo.create({
      data: {
        nombre,
        activo: activo ?? true,
        empresaId: req.user!.empresaId as string,
      }
    });
    res.status(201).json(nuevoFundo);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Ya existe un fundo con ese nombre.' });
    } else {
      res.status(500).json({ error: 'Error al crear fundo.' });
    }
  }
};

export const updateFundo = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;
  const { nombre, activo } = req.body;

  try {
    const fundo = await prisma.fundo.findUnique({ where: { id: id as string } });
    if (!fundo || fundo.empresaId !== req.user!.empresaId) {
      res.status(404).json({ error: 'Fundo no encontrado.' });
      return;
    }

    const updated = await prisma.fundo.update({
      where: { id: id as string },
      data: { nombre, activo }
    });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: 'Error al actualizar fundo.' });
  }
};

export const deleteFundo = async (req: AuthRequest, res: Response): Promise<void> => {
  const { id } = req.params;

  try {
    const fundo = await prisma.fundo.findUnique({ where: { id: id as string } });
    if (!fundo || fundo.empresaId !== req.user!.empresaId) {
      res.status(404).json({ error: 'Fundo no encontrado.' });
      return;
    }

    const countLotes = await prisma.lote.count({ where: { fundoId: id as string } });

    if (countLotes > 0) {
      // Soft delete
      await prisma.fundo.update({
        where: { id: id as string },
        data: { activo: false }
      });
      res.json({ message: 'Fundo desactivado exitosamente (tiene lotes activos).' });
    } else {
      await prisma.fundo.delete({ where: { id: id as string } });
      res.json({ message: 'Fundo eliminado exitosamente.' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar fundo.' });
  }
};


// ================= LOTES =================

export const createLote = async (req: AuthRequest, res: Response): Promise<void> => {
  const { fundoId } = req.params;
  const { nombre, hectareas, activo } = req.body;

  try {
    const fundo = await prisma.fundo.findUnique({ where: { id: fundoId as string } });
    if (!fundo || fundo.empresaId !== req.user!.empresaId) {
      res.status(404).json({ error: 'Fundo no encontrado.' });
      return;
    }

    const nuevoLote = await prisma.lote.create({
      data: {
        fundoId: fundoId as string,
        nombre,
        hectareas,
        activo: activo ?? true,
      }
    });
    res.status(201).json(nuevoLote);
  } catch (error: any) {
    if (error.code === 'P2002') {
      res.status(400).json({ error: 'Ya existe un lote con ese nombre en el fundo.' });
    } else {
      res.status(500).json({ error: 'Error al crear lote.' });
    }
  }
};

export const updateLote = async (req: AuthRequest, res: Response): Promise<void> => {
  const { fundoId, id } = req.params;
  const { nombre, hectareas, activo } = req.body;

  try {
    const lote = await prisma.lote.findUnique({ where: { id: id as string }, include: { fundo: true } });
    if (!lote || lote.fundo.empresaId !== req.user!.empresaId) {
      res.status(404).json({ error: 'Lote no encontrado.' });
      return;
    }

    const updated = await prisma.lote.update({
      where: { id: id as string },
      data: { nombre, hectareas, activo }
    });
    res.json(updated);
  } catch (error: any) {
    res.status(500).json({ error: 'Error al actualizar lote.' });
  }
};

export const deleteLote = async (req: AuthRequest, res: Response): Promise<void> => {
  const { fundoId, id } = req.params;

  try {
    const lote = await prisma.lote.findUnique({ where: { id: id as string }, include: { fundo: true } });
    if (!lote || lote.fundo.empresaId !== req.user!.empresaId) {
      res.status(404).json({ error: 'Lote no encontrado.' });
      return;
    }

    const countRegistros = await prisma.registroCosecha.count({ where: { loteId: id as string } });

    if (countRegistros > 0) {
      await prisma.lote.update({
        where: { id: id as string },
        data: { activo: false }
      });
      res.json({ message: 'Lote desactivado exitosamente (tiene registros dependientes).' });
    } else {
      await prisma.lote.delete({ where: { id: id as string } });
      res.json({ message: 'Lote eliminado exitosamente.' });
    }
  } catch (error) {
    res.status(500).json({ error: 'Error al eliminar lote.' });
  }
};
