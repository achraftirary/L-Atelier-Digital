import { Request, Response } from 'express';
import prisma from '../config/database';
import { computePredictiveStats } from '../services/predictive.service';
import { computeIntelligence } from '../services/intelligence.service';

interface EfficiencyPoint {
  label: string;
  real: number;
  baseline: number;
}

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

const daysBetween = (start: Date, end: Date) => {
  const ms = end.getTime() - start.getTime();
  return ms > 0 ? ms / (1000 * 60 * 60 * 24) : 0;
};

export const getEfficiencyStats = async (_req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      include: {
        units: {
          include: {
            productionItems: {
              select: {
                status: true,
                updatedAt: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const now = new Date();

    const projectStats = projects.map((project) => {
      const totalUnits = project.units.length;
      const deliveredUnits = project.units.filter((unit) =>
        unit.productionItems.length > 0 &&
        unit.productionItems.every((item) => item.status === 'LIVRE' || item.status === 'EN_POSE')
      ).length;

      const realRate = totalUnits > 0 ? Math.round((deliveredUnits / totalUnits) * 100) : 0;

      const start = new Date(project.createdAt);
      const end = project.expectedEndDate ? new Date(project.expectedEndDate) : new Date(start.getTime() + 30 * 24 * 60 * 60 * 1000);
      const totalDurationMs = Math.max(end.getTime() - start.getTime(), 1);
      const elapsedMs = now.getTime() - start.getTime();
      const baselineNow = clamp(Math.round((elapsedMs / totalDurationMs) * 100), 0, 100);

      const points: EfficiencyPoint[] = [];
      const pointsCount = 8;
      for (let i = 0; i <= pointsCount; i += 1) {
        const ratio = i / pointsCount;
        const pointDate = new Date(start.getTime() + totalDurationMs * ratio);
        const baseline = Math.round(ratio * 100);

        let realAtPoint = 0;
        if (totalUnits > 0) {
          const deliveredAtPoint = project.units.filter((unit) =>
            unit.productionItems.length > 0 &&
            unit.productionItems.every(
              (item) =>
                (item.status === 'LIVRE' || item.status === 'EN_POSE') &&
                new Date(item.updatedAt).getTime() <= pointDate.getTime()
            )
          ).length;
          realAtPoint = Math.round((deliveredAtPoint / totalUnits) * 100);
        }

        points.push({
          label: pointDate.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }),
          real: realAtPoint,
          baseline,
        });
      }

      return {
        projectId: project.id,
        projectName: project.name,
        totalUnits,
        deliveredUnits,
        realRate,
        baselineNow,
        expectedEndDate: end.toISOString(),
        points,
      };
    });

    const totalUnitsGlobal = projectStats.reduce((sum, p) => sum + p.totalUnits, 0);
    const deliveredUnitsGlobal = projectStats.reduce((sum, p) => sum + p.deliveredUnits, 0);
    const globalRate = totalUnitsGlobal > 0 ? Math.round((deliveredUnitsGlobal / totalUnitsGlobal) * 100) : 0;

    res.json({
      generatedAt: now.toISOString(),
      globalRate,
      totalUnitsGlobal,
      deliveredUnitsGlobal,
      projects: projectStats,
    });
  } catch (error) {
    console.error('Error computing efficiency stats:', error);
    res.status(500).json({ error: 'Erreur lors du calcul des statistiques d efficacite' });
  }
};

export const getLogisticsStats = async (_req: Request, res: Response) => {
  try {
    const projects = await prisma.project.findMany({
      include: {
        units: {
          include: {
            projectRequirements: {
              include: { inventoryItem: true },
            },
            productionItems: {
              select: {
                status: true,
                updatedAt: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });

    const projectStats = projects.map((project) => {
      let totalRequiredQty = 0;
      let totalReceivedQty = 0;
      let missingArticlesCount = 0;
      let readyUnits = 0;
      const delayValues: number[] = [];

      project.units.forEach((unit) => {
        const requirements = unit.projectRequirements;

        let unitReady = requirements.length > 0;
        requirements.forEach((req) => {
          const required = req.requiredQty;
          const received = Math.min(req.receivedQty, required);
          totalRequiredQty += required;
          totalReceivedQty += received;

          const requirementMissing =
            !req.isReceived ||
            req.receivedQty < req.requiredQty ||
            req.inventoryItem.quantityInStock < req.requiredQty;

          if (requirementMissing) {
            missingArticlesCount += 1;
            unitReady = false;
          }
        });

        if (unitReady) {
          readyUnits += 1;
        }

        const firstReception = requirements
          .map((req) => req.receivedAt)
          .filter((date): date is Date => Boolean(date))
          .sort((a, b) => a.getTime() - b.getTime())[0];

        const isPoseCompleted =
          unit.productionItems.length > 0 &&
          unit.productionItems.every((item) => item.status === 'LIVRE' || item.status === 'EN_POSE');

        if (firstReception && isPoseCompleted) {
          const lastPoseUpdate = unit.productionItems
            .map((item) => item.updatedAt)
            .sort((a, b) => b.getTime() - a.getTime())[0];

          delayValues.push(daysBetween(firstReception, lastPoseUpdate));
        }
      });

      const stockCompletionRate = totalRequiredQty > 0
        ? Math.round((totalReceivedQty / totalRequiredQty) * 100)
        : 0;

      const averageReceptionToPoseDelayDays = delayValues.length > 0
        ? Number((delayValues.reduce((sum, d) => sum + d, 0) / delayValues.length).toFixed(1))
        : null;

      return {
        projectId: project.id,
        projectName: project.name,
        totalUnits: project.units.length,
        readyUnits,
        stockCompletionRate,
        missingArticlesCount,
        averageReceptionToPoseDelayDays,
        isReadyToInstall: missingArticlesCount === 0 && project.units.length > 0,
      };
    });

    const totalRequiredGlobal = projectStats.reduce((sum, p) => sum + p.totalUnits, 0);
    const readyUnitsGlobal = projectStats.reduce((sum, p) => sum + p.readyUnits, 0);
    const globalReadyRate = totalRequiredGlobal > 0
      ? Math.round((readyUnitsGlobal / totalRequiredGlobal) * 100)
      : 0;

    res.json({
      generatedAt: new Date().toISOString(),
      globalReadyRate,
      totalUnitsGlobal: totalRequiredGlobal,
      readyUnitsGlobal,
      projects: projectStats,
    });
  } catch (error) {
    console.error('Error computing logistics stats:', error);
    res.status(500).json({ error: 'Erreur lors du calcul des statistiques logistiques' });
  }
};

export const getIntelligenceStats = async (_req: Request, res: Response) => {
  try {
    const result = await computeIntelligence();
    res.json(result);
  } catch (error) {
    console.error('Error computing intelligence stats:', error);
    res.status(500).json({ error: 'Erreur lors du calcul des statistiques intelligence' });
  }
};

export const getPredictionsStats = async (_req: Request, res: Response) => {
  try {
    const prediction = await computePredictiveStats();
    const totalAlerts = prediction.alerts.length;
    const riskyAlerts = prediction.alerts.filter((alert) => alert.isDelayRisk).length;

    res.json({
      ...prediction,
      totalAlerts,
      riskyAlerts,
      healthyAlerts: totalAlerts - riskyAlerts,
    });
  } catch (error) {
    console.error('Error computing predictive stats:', error);
    res.status(500).json({ error: 'Erreur lors du calcul des predictions logistiques' });
  }
};
