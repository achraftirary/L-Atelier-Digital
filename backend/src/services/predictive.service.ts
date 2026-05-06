import prisma from '../config/database';

export interface SupplierDelayStats {
  supplier: string;
  historicalSamples: number;
  averageDelayDays: number;
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface SupplierDelayPrediction {
  projectId: string;
  projectName: string;
  unitId: string;
  unitIdentifier: string;
  supplier: string;
  inventoryItemId: string;
  inventoryItemName: string;
  requiredQty: number;
  receivedQty: number;
  plannedPoseDate: string;
  averageDelayDays: number;
  estimatedReceptionDate: string;
  riskLevel: RiskLevel;
  isDelayRisk: boolean;
  message: string;
}

interface PredictiveStatsResult {
  generatedAt: string;
  globalAverageDelayDays: number;
  suppliers: SupplierDelayStats[];
  alerts: SupplierDelayPrediction[];
}

const ONE_DAY_MS = 1000 * 60 * 60 * 24;

const diffDays = (from: Date, to: Date) => {
  const diff = to.getTime() - from.getTime();
  return Math.max(diff / ONE_DAY_MS, 0);
};

const riskByGapDays = (gapDays: number): RiskLevel => {
  if (gapDays <= 1) return 'LOW';
  if (gapDays <= 4) return 'MEDIUM';
  return 'HIGH';
};

export const computePredictiveStats = async (): Promise<PredictiveStatsResult> => {
  const history = await prisma.projectRequirement.findMany({
    where: {
      receivedAt: { not: null },
      isReceived: true,
    },
    include: {
      inventoryItem: true,
    },
  });

  const grouped = new Map<string, number[]>();

  history.forEach((entry) => {
    if (!entry.receivedAt) return;
    const supplier = entry.inventoryItem.supplier.trim();
    const delay = diffDays(new Date(entry.createdAt), new Date(entry.receivedAt));
    const current = grouped.get(supplier) ?? [];
    current.push(delay);
    grouped.set(supplier, current);
  });

  const suppliers = Array.from(grouped.entries())
    .map(([supplier, delays]) => ({
      supplier,
      historicalSamples: delays.length,
      averageDelayDays: Number((delays.reduce((sum, d) => sum + d, 0) / delays.length).toFixed(1)),
    }))
    .sort((a, b) => b.historicalSamples - a.historicalSamples);

  const globalAverageDelayDays = suppliers.length > 0
    ? Number((suppliers.reduce((sum, supplier) => sum + supplier.averageDelayDays, 0) / suppliers.length).toFixed(1))
    : 7;

  const supplierDelayMap = new Map(suppliers.map((supplier) => [supplier.supplier, supplier.averageDelayDays]));

  const pendingRequirements = await prisma.projectRequirement.findMany({
    where: {
      OR: [
        { isReceived: false },
        { receivedAt: null },
      ],
    },
    include: {
      inventoryItem: true,
      unit: {
        include: {
          project: true,
        },
      },
    },
  });

  const now = new Date();

  const alerts: SupplierDelayPrediction[] = pendingRequirements
    .filter((requirement) => requirement.receivedQty < requirement.requiredQty || !requirement.isReceived)
    .filter((requirement) => Boolean(requirement.unit.project.expectedEndDate))
    .map((requirement) => {
      const plannedPoseDate = new Date(requirement.unit.project.expectedEndDate as Date);
      const supplier = requirement.inventoryItem.supplier;
      const averageDelayDays = supplierDelayMap.get(supplier) ?? globalAverageDelayDays;
      const estimatedReception = new Date(now.getTime() + averageDelayDays * ONE_DAY_MS);

      const gapDays = diffDays(plannedPoseDate, estimatedReception);
      const isDelayRisk = estimatedReception.getTime() > plannedPoseDate.getTime();
      const riskLevel = isDelayRisk ? riskByGapDays(gapDays) : 'LOW';

      const message = isDelayRisk
        ? `Risque de retard: reception estimee apres la pose prevue (+${gapDays.toFixed(1)}j).`
        : 'Delai fournisseur compatible avec la date de pose prevue.';

      return {
        projectId: requirement.unit.project.id,
        projectName: requirement.unit.project.name,
        unitId: requirement.unit.id,
        unitIdentifier: requirement.unit.unitIdentifier,
        supplier,
        inventoryItemId: requirement.inventoryItem.id,
        inventoryItemName: requirement.inventoryItem.name,
        requiredQty: requirement.requiredQty,
        receivedQty: requirement.receivedQty,
        plannedPoseDate: plannedPoseDate.toISOString(),
        averageDelayDays,
        estimatedReceptionDate: estimatedReception.toISOString(),
        riskLevel,
        isDelayRisk,
        message,
      };
    })
    .sort((a, b) => {
      if (a.isDelayRisk !== b.isDelayRisk) return a.isDelayRisk ? -1 : 1;
      return new Date(a.plannedPoseDate).getTime() - new Date(b.plannedPoseDate).getTime();
    });

  return {
    generatedAt: new Date().toISOString(),
    globalAverageDelayDays,
    suppliers,
    alerts,
  };
};
