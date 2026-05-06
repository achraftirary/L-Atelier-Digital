import { Request, Response } from 'express';
import prisma from '../config/database';
import { CreateDebitSheetDto } from '../types';

export const getDebitSheetsByUnit = async (req: Request, res: Response) => {
  try {
    const { unitId } = req.params;

    const sheets = await prisma.debitSheet.findMany({
      where: { unitId },
      include: {
        materials: {
          include: { material: true },
          orderBy: { createdAt: 'asc' },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    res.json(sheets);
  } catch (error) {
    console.error('Error fetching debit sheets:', error);
    res.status(500).json({ error: 'Erreur lors de la recuperation des feuilles de debit' });
  }
};

export const createDebitSheet = async (req: Request, res: Response) => {
  try {
    const { unitId, productionItemId, title, materials }: CreateDebitSheetDto = req.body;

    if (!unitId || !title || !Array.isArray(materials) || materials.length === 0) {
      return res.status(400).json({ error: 'Unite, titre et materiaux sont requis' });
    }

    const sheet = await prisma.debitSheet.create({
      data: {
        unitId,
        productionItemId,
        title: title.trim(),
        materials: {
          create: materials.map((line) => ({
            materialId: line.materialId,
            requiredQty: Number(line.requiredQty),
          })),
        },
      },
      include: {
        materials: {
          include: { material: true },
        },
      },
    });

    res.status(201).json(sheet);
  } catch (error) {
    console.error('Error creating debit sheet:', error);
    res.status(500).json({ error: 'Erreur lors de la creation de la feuille de debit' });
  }
};

export const updateDebitSheet = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { title, materials } = req.body as { title?: string; materials?: Array<{ materialId: string; requiredQty: number }> };

    const sheet = await prisma.$transaction(async (tx) => {
      const updated = await tx.debitSheet.update({
        where: { id },
        data: {
          ...(title !== undefined && { title: title.trim() }),
        },
      });

      if (materials) {
        await tx.debitSheetMaterial.deleteMany({ where: { debitSheetId: id } });
        if (materials.length > 0) {
          await tx.debitSheetMaterial.createMany({
            data: materials.map((line) => ({
              debitSheetId: id,
              materialId: line.materialId,
              requiredQty: Number(line.requiredQty),
            })),
          });
        }
      }

      return tx.debitSheet.findUnique({
        where: { id: updated.id },
        include: {
          materials: {
            include: { material: true },
            orderBy: { createdAt: 'asc' },
          },
        },
      });
    });

    res.json(sheet);
  } catch (error) {
    console.error('Error updating debit sheet:', error);
    res.status(500).json({ error: 'Erreur lors de la mise a jour de la feuille de debit' });
  }
};

export const deleteDebitSheet = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.debitSheet.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting debit sheet:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression de la feuille de debit' });
  }
};
