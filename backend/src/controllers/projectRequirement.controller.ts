import { Request, Response } from 'express';
import prisma from '../config/database';
import { CreateProjectRequirementDto, UpdateProjectRequirementDto } from '../types';

export const getRequirementsByUnit = async (req: Request, res: Response) => {
  try {
    const { unitId } = req.params;

    const requirements = await prisma.projectRequirement.findMany({
      where: { unitId },
      include: { inventoryItem: true, unit: true },
      orderBy: { createdAt: 'asc' },
    });

    res.json(requirements);
  } catch (error) {
    console.error('Error fetching project requirements:', error);
    res.status(500).json({ error: 'Erreur lors de la recuperation des besoins unite' });
  }
};

export const createProjectRequirement = async (req: Request, res: Response) => {
  try {
    const { unitId, inventoryItemId, requiredQty }: CreateProjectRequirementDto = req.body;

    if (!unitId || !inventoryItemId || requiredQty === undefined) {
      return res.status(400).json({ error: 'Unite, article et quantite requise sont obligatoires' });
    }

    const requirement = await prisma.projectRequirement.create({
      data: {
        unitId,
        inventoryItemId,
        requiredQty: Number(requiredQty),
      },
      include: { inventoryItem: true, unit: true },
    });

    res.status(201).json(requirement);
  } catch (error) {
    console.error('Error creating project requirement:', error);
    res.status(500).json({ error: 'Erreur lors de la creation du besoin unite' });
  }
};

export const updateProjectRequirement = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const data: UpdateProjectRequirementDto = req.body;

    const nextReceivedQty = data.receivedQty !== undefined ? Number(data.receivedQty) : undefined;
    const nextRequiredQty = data.requiredQty !== undefined ? Number(data.requiredQty) : undefined;
    const nextIsReceived =
      data.isReceived !== undefined
        ? Boolean(data.isReceived)
        : nextReceivedQty !== undefined && nextRequiredQty !== undefined
          ? nextReceivedQty >= nextRequiredQty
          : undefined;

    const updated = await prisma.projectRequirement.update({
      where: { id },
      data: {
        ...(nextRequiredQty !== undefined && { requiredQty: nextRequiredQty }),
        ...(nextReceivedQty !== undefined && { receivedQty: nextReceivedQty }),
        ...(nextIsReceived !== undefined && { isReceived: nextIsReceived }),
        ...((nextIsReceived === true || (nextReceivedQty !== undefined && nextReceivedQty > 0)) && {
          receivedAt: new Date(),
        }),
      },
      include: { inventoryItem: true, unit: true },
    });

    res.json(updated);
  } catch (error) {
    console.error('Error updating project requirement:', error);
    res.status(500).json({ error: 'Erreur lors de la mise a jour du besoin unite' });
  }
};

export const markRequirementAsReceived = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const requirement = await prisma.projectRequirement.findUnique({
      where: { id },
      include: { inventoryItem: true },
    });

    if (!requirement) {
      return res.status(404).json({ error: 'Besoin unite non trouve' });
    }

    if (requirement.inventoryItem.quantityInStock < requirement.requiredQty) {
      return res.status(409).json({
        code: 'INSUFFICIENT_TRANSIT_STOCK',
        error: 'Stock de transit insuffisant pour marquer ce besoin comme recu.',
        detail: {
          article: requirement.inventoryItem.name,
          reference: requirement.inventoryItem.reference,
          requiredQty: requirement.requiredQty,
          availableQty: requirement.inventoryItem.quantityInStock,
        },
      });
    }

    const [updated] = await prisma.$transaction([
      prisma.projectRequirement.update({
        where: { id },
        data: {
          receivedQty: requirement.requiredQty,
          isReceived: true,
          receivedAt: new Date(),
        },
        include: { inventoryItem: true, unit: true },
      }),
      prisma.inventoryItem.update({
        where: { id: requirement.inventoryItemId },
        data: {
          quantityInStock: Math.max(0, requirement.inventoryItem.quantityInStock - requirement.requiredQty),
        },
      }),
    ]);

    res.json(updated);
  } catch (error) {
    console.error('Error receiving requirement:', error);
    res.status(500).json({ error: 'Erreur lors de la reception du besoin unite' });
  }
};

export const deleteProjectRequirement = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    await prisma.projectRequirement.delete({ where: { id } });
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting project requirement:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression du besoin unite' });
  }
};
