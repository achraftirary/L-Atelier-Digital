import { Request, Response } from 'express';
import prisma from '../config/database';
import { CreateProductionItemDto, UpdateProductionItemDto } from '../types';
import { ProductionStatus } from '@prisma/client';
import { sendStatusChangeNotification } from '../services/email.service';

// Mapping des statuts vers le pourcentage d'avancement
const STATUS_TO_PROGRESS: Record<ProductionStatus, number> = {
  ATTENTE_PLAN: 0,
  EN_COURS_FABRICATION: 50,
  TERMINE_USINE: 75,
  LIVRE: 100,
  EN_POSE: 100,
};

interface StockShortage {
  materialId: string;
  materialName: string;
  requiredQty: number;
  stockActuel: number;
  unit: string;
  missingQty: number;
}

interface RequirementGap {
  requirementId: string;
  articleName: string;
  reference: string;
  requiredQty: number;
  receivedQty: number;
  quantityInStock: number;
  unit: string;
  isReceived: boolean;
}

const checkStockForProductionItem = async (itemId: string) => {
  const sheet = await prisma.debitSheet.findFirst({
    where: { productionItemId: itemId },
    include: {
      materials: {
        include: { material: true },
      },
    },
  });

  if (!sheet) {
    return {
      hasSheet: false,
      shortages: [] as StockShortage[],
    };
  }

  const shortages: StockShortage[] = sheet.materials
    .filter((line) => line.requiredQty > line.material.stockActuel)
    .map((line) => ({
      materialId: line.materialId,
      materialName: line.material.name,
      requiredQty: line.requiredQty,
      stockActuel: line.material.stockActuel,
      unit: line.material.unit,
      missingQty: Number((line.requiredQty - line.material.stockActuel).toFixed(2)),
    }));

  return {
    hasSheet: true,
    shortages,
  };
};

const checkUnitTransitReadiness = async (unitId: string) => {
  const requirements = await prisma.projectRequirement.findMany({
    where: { unitId },
    include: { inventoryItem: true },
    orderBy: { createdAt: 'asc' },
  });

  if (requirements.length === 0) {
    return {
      hasRequirements: false,
      missing: [] as RequirementGap[],
    };
  }

  const missing: RequirementGap[] = requirements
    .filter(
      (req) =>
        !req.isReceived ||
        req.receivedQty < req.requiredQty ||
        req.inventoryItem.quantityInStock < req.requiredQty
    )
    .map((req) => ({
      requirementId: req.id,
      articleName: req.inventoryItem.name,
      reference: req.inventoryItem.reference,
      requiredQty: req.requiredQty,
      receivedQty: req.receivedQty,
      quantityInStock: req.inventoryItem.quantityInStock,
      unit: req.inventoryItem.unit,
      isReceived: req.isReceived,
    }));

  return {
    hasRequirements: true,
    missing,
  };
};

// GET /api/production-items - Obtenir tous les items de production
export const getAllProductionItems = async (req: Request, res: Response) => {
  try {
    const items = await prisma.productionItem.findMany({
      include: {
        unit: {
          include: {
            project: true,
          },
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
    
    res.json(items);
  } catch (error) {
    console.error('Error fetching production items:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des items de production' });
  }
};

// GET /api/production-items/:id - Obtenir un item de production par ID
export const getProductionItemById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    const item = await prisma.productionItem.findUnique({
      where: { id },
      include: {
        unit: {
          include: {
            project: true,
          },
        },
      },
    });
    
    if (!item) {
      return res.status(404).json({ error: 'Item de production non trouvé' });
    }
    
    res.json(item);
  } catch (error) {
    console.error('Error fetching production item:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération de l\'item de production' });
  }
};

// GET /api/units/:unitId/production-items - Obtenir tous les items d'une unité
export const getProductionItemsByUnit = async (req: Request, res: Response) => {
  try {
    const { unitId } = req.params;
    
    const items = await prisma.productionItem.findMany({
      where: { unitId },
      orderBy: {
        createdAt: 'asc',
      },
    });
    
    res.json(items);
  } catch (error) {
    console.error('Error fetching production items by unit:', error);
    res.status(500).json({ error: 'Erreur lors de la récupération des items de production' });
  }
};

// POST /api/production-items - Créer un nouveau item de production
export const createProductionItem = async (req: Request, res: Response) => {
  try {
    const { designation, dimensions, quantity, finishing, unitId }: CreateProductionItemDto = req.body;
    
    if (!designation || !dimensions || !quantity || !finishing || !unitId) {
      return res.status(400).json({ error: 'Tous les champs requis doivent être fournis' });
    }
    
    const item = await prisma.productionItem.create({
      data: {
        designation,
        dimensions,
        quantity,
        finishing,
        unitId,
        status: ProductionStatus.ATTENTE_PLAN,
        progressPercentage: 0,
      },
      include: {
        unit: true,
      },
    });
    
    res.status(201).json(item);
  } catch (error) {
    console.error('Error creating production item:', error);
    res.status(500).json({ error: 'Erreur lors de la création de l\'item de production' });
  }
};

// PUT /api/production-items/:id - Mettre à jour un item de production
export const updateProductionItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData: UpdateProductionItemDto = req.body;
    const force = Boolean((req.body as { force?: boolean }).force);
    
    // Logique métier : Si le statut change, mettre à jour automatiquement le progressPercentage
    let progressPercentage = updateData.progressPercentage;
    
    if (updateData.status) {
      const status = updateData.status as ProductionStatus;
      
      // Vérifier que le statut est valide
      if (!Object.values(ProductionStatus).includes(status)) {
        return res.status(400).json({ error: 'Statut invalide' });
      }
      
      // Mise à jour automatique du progressPercentage basé sur le statut
      progressPercentage = STATUS_TO_PROGRESS[status];
    }

    // Récupérer l'ancien statut avant mise à jour (pour la notification manager)
    const oldItem = updateData.status
      ? await prisma.productionItem.findUnique({
          where: { id },
          include: { unit: { include: { project: true } } },
        })
      : null;

    // Validation stock à l'entrée en fabrication
    if (
      updateData.status === ProductionStatus.EN_COURS_FABRICATION &&
      (!oldItem || oldItem.status !== ProductionStatus.EN_COURS_FABRICATION)
    ) {
      const stockCheck = await checkStockForProductionItem(id);

      if (!stockCheck.hasSheet && !force) {
        return res.status(409).json({
          code: 'MISSING_DEBIT_SHEET',
          error: 'Aucune feuille de debit associee. Impossible de verifier le stock.',
          canProceedWithWarning: true,
        });
      }

      if (stockCheck.shortages.length > 0 && !force) {
        return res.status(409).json({
          code: 'INSUFFICIENT_STOCK',
          error: 'Stock insuffisant pour passer en fabrication.',
          shortages: stockCheck.shortages,
          canProceedWithWarning: true,
        });
      }
    }

    if (
      updateData.status === ProductionStatus.TERMINE_USINE &&
      oldItem &&
      oldItem.status !== ProductionStatus.TERMINE_USINE
    ) {
      const transitCheck = await checkUnitTransitReadiness(oldItem.unitId);

      if (transitCheck.hasRequirements && transitCheck.missing.length > 0 && !force) {
        return res.status(409).json({
          code: 'UNIT_NOT_READY_FOR_INSTALL',
          error: 'Accessoires manquants en reception: verifiez le stock de transit avant de valider.',
          missingRequirements: transitCheck.missing,
          canProceedWithWarning: true,
        });
      }
    }

    // Deduct materials from stock when fabrication starts
    if (
      updateData.status === ProductionStatus.EN_COURS_FABRICATION &&
      oldItem &&
      oldItem.status !== ProductionStatus.EN_COURS_FABRICATION
    ) {
      const sheet = await prisma.debitSheet.findFirst({
        where: { productionItemId: id },
        include: { materials: { include: { material: true } } },
      });
      if (sheet) {
        for (const line of sheet.materials) {
          const newStock = Math.max(0, line.material.stockActuel - line.requiredQty);
          await prisma.material.update({
            where: { id: line.materialId },
            data: { stockActuel: newStock },
          });
        }
      }
    }

    const item = await prisma.productionItem.update({
      where: { id },
      data: {
        ...(updateData.designation && { designation: updateData.designation }),
        ...(updateData.dimensions && { dimensions: updateData.dimensions }),
        ...(updateData.quantity !== undefined && { quantity: updateData.quantity }),
        ...(updateData.finishing && { finishing: updateData.finishing }),
        ...(updateData.status && { status: updateData.status as ProductionStatus }),
        ...(progressPercentage !== undefined && { progressPercentage }),
        ...(updateData.clientObservation !== undefined && { clientObservation: updateData.clientObservation }),
        ...(updateData.internalObservation !== undefined && { internalObservation: updateData.internalObservation }),
        ...(updateData.reliquat !== undefined && { reliquat: updateData.reliquat }),
      },
      include: {
        unit: { include: { project: true } },
      },
    });

    // Log the status transition for AI analytics
    if (oldItem && updateData.status && oldItem.status !== (updateData.status as ProductionStatus)) {
      await prisma.statusChangeLog.create({
        data: {
          productionItemId: id,
          fromStatus: oldItem.status,
          toStatus: updateData.status as ProductionStatus,
        },
      }).catch(() => { /* non-blocking */ });
    }

    // Notification manager si le statut a changé
    if (oldItem && updateData.status && oldItem.status !== (updateData.status as ProductionStatus)) {
      sendStatusChangeNotification({
        item: {
          designation: item.designation,
          dimensions: item.dimensions,
          quantity: item.quantity,
          finishing: item.finishing,
          clientObservation: item.clientObservation,
          internalObservation: item.internalObservation,
          reliquat: item.reliquat ?? undefined,
        },
        projectName: item.unit.project.name,
        clientName: item.unit.project.clientName,
        unitIdentifier: item.unit.unitIdentifier,
        oldStatus: oldItem.status,
        newStatus: updateData.status as ProductionStatus,
      }).catch((err) => console.error('Manager notification failed:', err));
    }

    res.json(item);
  } catch (error) {
    console.error('Error updating production item:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour de l\'item de production' });
  }
};

// PATCH /api/production-items/:id/status - Mettre à jour uniquement le statut (drag & drop)
export const updateProductionItemStatus = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    const force = Boolean((req.body as { force?: boolean }).force);
    
    if (!status) {
      return res.status(400).json({ error: 'Le statut est requis' });
    }
    
    // Vérifier que le statut est valide
    if (!Object.values(ProductionStatus).includes(status as ProductionStatus)) {
      return res.status(400).json({ error: 'Statut invalide' });
    }
    
    const productionStatus = status as ProductionStatus;
    const progressPercentage = STATUS_TO_PROGRESS[productionStatus];

    // Récupérer l'ancien item avec son contexte avant mise à jour
    const oldItem = await prisma.productionItem.findUnique({
      where: { id },
      include: { unit: { include: { project: true } } },
    });
    
    // Validation stock à l'entrée en fabrication
    if (
      productionStatus === ProductionStatus.EN_COURS_FABRICATION &&
      oldItem &&
      oldItem.status !== ProductionStatus.EN_COURS_FABRICATION
    ) {
      const stockCheck = await checkStockForProductionItem(id);

      if (!stockCheck.hasSheet && !force) {
        return res.status(409).json({
          code: 'MISSING_DEBIT_SHEET',
          error: 'Aucune feuille de debit associee. Impossible de verifier le stock.',
          canProceedWithWarning: true,
        });
      }

      if (stockCheck.shortages.length > 0 && !force) {
        return res.status(409).json({
          code: 'INSUFFICIENT_STOCK',
          error: 'Stock insuffisant pour passer en fabrication.',
          shortages: stockCheck.shortages,
          canProceedWithWarning: true,
        });
      }
    }

    if (
      productionStatus === ProductionStatus.TERMINE_USINE &&
      oldItem &&
      oldItem.status !== ProductionStatus.TERMINE_USINE
    ) {
      const transitCheck = await checkUnitTransitReadiness(oldItem.unitId);

      if (transitCheck.hasRequirements && transitCheck.missing.length > 0 && !force) {
        return res.status(409).json({
          code: 'UNIT_NOT_READY_FOR_INSTALL',
          error: 'Accessoires manquants en reception: verifiez le stock de transit avant de valider.',
          missingRequirements: transitCheck.missing,
          canProceedWithWarning: true,
        });
      }
    }

    // Deduct materials from stock when fabrication starts
    if (
      productionStatus === ProductionStatus.EN_COURS_FABRICATION &&
      oldItem &&
      oldItem.status !== ProductionStatus.EN_COURS_FABRICATION
    ) {
      const sheet = await prisma.debitSheet.findFirst({
        where: { productionItemId: id },
        include: { materials: { include: { material: true } } },
      });
      if (sheet) {
        for (const line of sheet.materials) {
          const newStock = Math.max(0, line.material.stockActuel - line.requiredQty);
          await prisma.material.update({
            where: { id: line.materialId },
            data: { stockActuel: newStock },
          });
        }
      }
    }

    const item = await prisma.productionItem.update({
      where: { id },
      data: {
        status: productionStatus,
        progressPercentage,
      },
      include: {
        unit: { include: { project: true } },
      },
    });

    // Log the status transition for AI analytics
    if (oldItem && oldItem.status !== productionStatus) {
      await prisma.statusChangeLog.create({
        data: {
          productionItemId: id,
          fromStatus: oldItem.status,
          toStatus: productionStatus,
        },
      }).catch(() => { /* non-blocking */ });
    }

    // Notification manager si le statut a réellement changé
    if (oldItem && oldItem.status !== productionStatus) {
      sendStatusChangeNotification({
        item: {
          designation: item.designation,
          dimensions: item.dimensions,
          quantity: item.quantity,
          finishing: item.finishing,
          clientObservation: item.clientObservation,
          internalObservation: item.internalObservation,
          reliquat: item.reliquat ?? undefined,
        },
        projectName: item.unit.project.name,
        clientName: item.unit.project.clientName,
        unitIdentifier: item.unit.unitIdentifier,
        oldStatus: oldItem.status,
        newStatus: productionStatus,
      }).catch((err) => console.error('Manager notification failed:', err));
    }
    
    res.json(item);
  } catch (error) {
    console.error('Error updating production item status:', error);
    res.status(500).json({ error: 'Erreur lors de la mise à jour du statut' });
  }
};

// DELETE /api/production-items/:id - Supprimer un item de production
export const deleteProductionItem = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    await prisma.productionItem.delete({
      where: { id },
    });
    
    res.status(204).send();
  } catch (error) {
    console.error('Error deleting production item:', error);
    res.status(500).json({ error: 'Erreur lors de la suppression de l\'item de production' });
  }
};
