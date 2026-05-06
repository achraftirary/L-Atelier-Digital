import { Request, Response } from 'express';
import prisma from '../config/database';
import { CreateMaterialDto, UpdateMaterialDto } from '../types';

export const getAllMaterials = async (_req: Request, res: Response) => {
  try {
    const materials = await prisma.material.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(materials);
  } catch (error) {
    console.error('Error fetching materials:', error);
    res.status(500).json({ error: 'Erreur lors de la recuperation des materiaux' });
  }
};

export const createMaterial = async (req: Request, res: Response) => {
  try {
    const { name, essence, dimensions, stockActuel, unit }: CreateMaterialDto = req.body;

    if (!name || !essence || !dimensions || stockActuel === undefined || !unit) {
      return res.status(400).json({ error: 'Tous les champs materiau sont requis' });
    }

    const material = await prisma.material.create({
      data: {
        name: name.trim(),
        essence: essence.trim(),
        dimensions: dimensions.trim(),
        stockActuel: Number(stockActuel),
        unit: unit.trim(),
      },
    });

    res.status(201).json(material);
  } catch (error) {
    console.error('Error creating material:', error);
    res.status(500).json({ error: 'Erreur lors de la creation du materiau' });
  }
};

export const updateMaterial = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const data: UpdateMaterialDto = req.body;

    const material = await prisma.material.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.essence !== undefined && { essence: data.essence.trim() }),
        ...(data.dimensions !== undefined && { dimensions: data.dimensions.trim() }),
        ...(data.stockActuel !== undefined && { stockActuel: Number(data.stockActuel) }),
        ...(data.unit !== undefined && { unit: data.unit.trim() }),
      },
    });

    res.json(material);
  } catch (error) {
    console.error('Error updating material:', error);
    res.status(500).json({ error: 'Erreur lors de la mise a jour du materiau' });
  }
};

export const deleteMaterial = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.material.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting material:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression du materiau' });
  }
};
