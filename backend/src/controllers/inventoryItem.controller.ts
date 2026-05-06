import { Request, Response } from 'express';
import prisma from '../config/database';
import { CreateInventoryItemDto, UpdateInventoryItemDto } from '../types';

export const getAllInventoryItems = async (_req: Request, res: Response) => {
  try {
    const items = await prisma.inventoryItem.findMany({ orderBy: { createdAt: 'desc' } });
    res.json(items);
  } catch (error) {
    console.error('Error fetching inventory items:', error);
    res.status(500).json({ error: 'Erreur lors de la recuperation des articles de transit' });
  }
};

export const createInventoryItem = async (req: Request, res: Response) => {
  try {
    const { name, supplier, reference, quantityInStock, unit }: CreateInventoryItemDto = req.body;

    if (!name || !supplier || !reference || quantityInStock === undefined || !unit) {
      return res.status(400).json({ error: 'Tous les champs article sont requis' });
    }

    const item = await prisma.inventoryItem.create({
      data: {
        name: name.trim(),
        supplier: supplier.trim(),
        reference: reference.trim(),
        quantityInStock: Number(quantityInStock),
        unit: unit.trim(),
      },
    });

    res.status(201).json(item);
  } catch (error) {
    console.error('Error creating inventory item:', error);
    res.status(500).json({ error: 'Erreur lors de la creation de l article de transit' });
  }
};

export const updateInventoryItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const data: UpdateInventoryItemDto = req.body;

    const item = await prisma.inventoryItem.update({
      where: { id },
      data: {
        ...(data.name !== undefined && { name: data.name.trim() }),
        ...(data.supplier !== undefined && { supplier: data.supplier.trim() }),
        ...(data.reference !== undefined && { reference: data.reference.trim() }),
        ...(data.quantityInStock !== undefined && { quantityInStock: Number(data.quantityInStock) }),
        ...(data.unit !== undefined && { unit: data.unit.trim() }),
      },
    });

    res.json(item);
  } catch (error) {
    console.error('Error updating inventory item:', error);
    res.status(500).json({ error: 'Erreur lors de la mise a jour de l article de transit' });
  }
};

export const deleteInventoryItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.inventoryItem.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting inventory item:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression de l article de transit' });
  }
};
