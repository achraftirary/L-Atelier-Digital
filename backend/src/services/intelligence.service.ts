import prisma from '../config/database';
import { ProductionStatus } from '@prisma/client';

const MS_DAY = 86_400_000;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
const daysSince = (d: Date) => (Date.now() - d.getTime()) / MS_DAY;
const daysUntil = (d: Date) => (d.getTime() - Date.now()) / MS_DAY;

// ─── Thresholds (days) per status before item is "stuck" ──────────────────────
const STUCK_THRESHOLDS: Partial<Record<ProductionStatus, number>> = {
  ATTENTE_PLAN: 5,
  EN_COURS_FABRICATION: 14,
  TERMINE_USINE: 7,
};

const DONE_STATUSES = new Set<ProductionStatus>(['LIVRE', 'EN_POSE']);
const COMPLETED_FOR_VELOCITY = new Set<ProductionStatus>(['TERMINE_USINE', 'LIVRE', 'EN_POSE']);

// ─── Types ────────────────────────────────────────────────────────────────────

export type RiskGrade = 'A' | 'B' | 'C' | 'D';

export interface ProjectRisk {
  projectId: string;
  projectName: string;
  clientName: string;
  expectedEndDate: string | null;
  daysUntilDeadline: number | null;
  totalItems: number;
  completedItems: number;
  completionPct: number;
  timeElapsedPct: number;
  scheduleGap: number;          // completionPct - timeElapsedPct (negative = behind)
  stuckCount: number;
  score: number;                // 0-100
  grade: RiskGrade;
  forecast: ForecastResult | null;
}

export interface StuckItem {
  itemId: string;
  designation: string;
  dimensions: string;
  status: ProductionStatus;
  stuckDays: number;
  projectName: string;
  unitIdentifier: string;
  lastMovedAt: string;
}

export interface ForecastResult {
  projectId: string;
  projectName: string;
  remainingItems: number;
  velocityPerDay: number;       // items reaching completion per day (last 14d)
  estimatedDaysLeft: number | null;
  estimatedFinishDate: string | null;
  willMeetDeadline: boolean | null;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}

export interface MaterialAlert {
  materialId: string;
  materialName: string;
  essence: string;
  dimensions: string;
  unit: string;
  currentStock: number;
  neededByPendingItems: number;
  shortfall: number;
  affectedItemsCount: number;
}

export interface WorkloadEntry {
  projectId: string;
  projectName: string;
  ATTENTE_PLAN: number;
  EN_COURS_FABRICATION: number;
  TERMINE_USINE: number;
  LIVRE: number;
  EN_POSE: number;
  total: number;
}

export interface IntelligenceResult {
  generatedAt: string;
  projectRisks: ProjectRisk[];
  stuckItems: StuckItem[];
  forecasts: ForecastResult[];
  materialAlerts: MaterialAlert[];
  workload: WorkloadEntry[];
  globalScore: number;
  globalGrade: RiskGrade;
}

// ─── Grade from score ─────────────────────────────────────────────────────────
function gradeFromScore(score: number): RiskGrade {
  if (score >= 80) return 'A';
  if (score >= 60) return 'B';
  if (score >= 40) return 'C';
  return 'D';
}

// ─── Main export ──────────────────────────────────────────────────────────────
export async function computeIntelligence(): Promise<IntelligenceResult> {
  const now = new Date();
  const fourteenDaysAgo = new Date(now.getTime() - 14 * MS_DAY);

  // ── Fetch all data in parallel ───────────────────────────────────────────
  const [projects, recentLogs, materials] = await Promise.all([
    prisma.project.findMany({
      include: {
        units: {
          include: {
            productionItems: {
              include: { statusChangeLogs: { orderBy: { changedAt: 'desc' }, take: 1 } },
            },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    }),
    // Status change logs from last 14 days reaching a "completed" status
    prisma.statusChangeLog.findMany({
      where: {
        changedAt: { gte: fourteenDaysAgo },
        toStatus: { in: ['TERMINE_USINE', 'LIVRE', 'EN_POSE'] },
      },
      include: {
        productionItem: {
          include: { unit: { include: { project: true } } },
        },
      },
    }),
    prisma.material.findMany({
      include: {
        debitSheetMaterials: {
          include: {
            debitSheet: {
              include: {
                productionItem: { select: { id: true, status: true } },
              },
            },
          },
        },
      },
    }),
  ]);

  // ── Velocity map: projectId → completions in last 14 days ────────────────
  const velocityByProject = new Map<string, number>();
  for (const log of recentLogs) {
    const pid = log.productionItem.unit.project.id;
    velocityByProject.set(pid, (velocityByProject.get(pid) ?? 0) + 1);
  }

  // ── Build per-project data ────────────────────────────────────────────────
  const projectRisks: ProjectRisk[] = [];
  const stuckItems: StuckItem[] = [];
  const forecasts: ForecastResult[] = [];
  const workload: WorkloadEntry[] = [];

  for (const project of projects) {
    const allItems = project.units.flatMap(u => u.productionItems);
    const totalItems = allItems.length;
    if (totalItems === 0) continue;

    // Completion
    const completedItems = allItems.filter(i => DONE_STATUSES.has(i.status)).length;
    const completionPct = Math.round((completedItems / totalItems) * 100);

    // Time elapsed %
    const startDate = project.plannedStartDate ?? project.createdAt;
    const endDate = project.expectedEndDate;
    let timeElapsedPct = 0;
    if (endDate) {
      const total = Math.max(endDate.getTime() - startDate.getTime(), 1);
      const elapsed = now.getTime() - startDate.getTime();
      timeElapsedPct = clamp(Math.round((elapsed / total) * 100), 0, 100);
    }
    const scheduleGap = completionPct - timeElapsedPct; // positive = ahead, negative = behind

    // Stuck items
    let stuckCount = 0;
    for (const unit of project.units) {
      for (const item of unit.productionItems) {
        const threshold = STUCK_THRESHOLDS[item.status];
        if (!threshold) continue;

        // Use last log entry date or item.updatedAt as proxy
        const lastLog = item.statusChangeLogs[0];
        const lastMoved = lastLog ? new Date(lastLog.changedAt) : new Date(item.updatedAt);
        const daysStuck = daysSince(lastMoved);

        if (daysStuck >= threshold) {
          stuckCount++;
          stuckItems.push({
            itemId: item.id,
            designation: item.designation,
            dimensions: item.dimensions,
            status: item.status,
            stuckDays: Math.round(daysStuck),
            projectName: project.name,
            unitIdentifier: unit.unitIdentifier,
            lastMovedAt: lastMoved.toISOString(),
          });
        }
      }
    }

    // Risk score (0–100)
    // Lower is worse: behind schedule, many stuck items, close deadline
    const behindPenalty = clamp(-scheduleGap, 0, 60); // 0-60 pts penalty for being behind
    const stuckPenalty = clamp((stuckCount / totalItems) * 40, 0, 40); // 0-40 pts for stuck ratio
    const score = clamp(Math.round(100 - behindPenalty * 0.6 - stuckPenalty * 0.4), 0, 100);
    const grade = gradeFromScore(score);

    // Velocity forecast
    const completionsInPeriod = velocityByProject.get(project.id) ?? 0;
    const velocityPerDay = completionsInPeriod / 14;
    const remainingItems = allItems.filter(i => !COMPLETED_FOR_VELOCITY.has(i.status)).length;

    let forecast: ForecastResult | null = null;
    if (velocityPerDay > 0) {
      const estimatedDaysLeft = Math.ceil(remainingItems / velocityPerDay);
      const estimatedFinishDate = new Date(now.getTime() + estimatedDaysLeft * MS_DAY);
      const willMeetDeadline = endDate ? estimatedFinishDate <= endDate : null;
      // Confidence based on data richness
      const confidence: 'HIGH' | 'MEDIUM' | 'LOW' =
        completionsInPeriod >= 5 ? 'HIGH' : completionsInPeriod >= 2 ? 'MEDIUM' : 'LOW';

      forecast = {
        projectId: project.id,
        projectName: project.name,
        remainingItems,
        velocityPerDay: Number(velocityPerDay.toFixed(2)),
        estimatedDaysLeft,
        estimatedFinishDate: estimatedFinishDate.toISOString(),
        willMeetDeadline,
        confidence,
      };
      forecasts.push(forecast);
    } else if (remainingItems > 0) {
      // No velocity data yet — still include with null estimates
      forecast = {
        projectId: project.id,
        projectName: project.name,
        remainingItems,
        velocityPerDay: 0,
        estimatedDaysLeft: null,
        estimatedFinishDate: null,
        willMeetDeadline: null,
        confidence: 'LOW',
      };
      forecasts.push(forecast);
    }

    // Workload row
    const wEntry: WorkloadEntry = {
      projectId: project.id,
      projectName: project.name,
      ATTENTE_PLAN: 0,
      EN_COURS_FABRICATION: 0,
      TERMINE_USINE: 0,
      LIVRE: 0,
      EN_POSE: 0,
      total: totalItems,
    };
    for (const item of allItems) {
      wEntry[item.status]++;
    }
    workload.push(wEntry);

    projectRisks.push({
      projectId: project.id,
      projectName: project.name,
      clientName: project.clientName,
      expectedEndDate: endDate ? endDate.toISOString() : null,
      daysUntilDeadline: endDate ? Math.ceil(daysUntil(endDate)) : null,
      totalItems,
      completedItems,
      completionPct,
      timeElapsedPct,
      scheduleGap,
      stuckCount,
      score,
      grade,
      forecast: forecast ?? null,
    });
  }

  // ── Material depletion alerts ─────────────────────────────────────────────
  const materialAlerts: MaterialAlert[] = [];
  for (const mat of materials) {
    // Sum up requirements from items still waiting/in fabrication
    let needed = 0;
    const affectedItemIds = new Set<string>();

    for (const dsm of mat.debitSheetMaterials) {
      const item = dsm.debitSheet.productionItem;
      if (!item) continue;
      if (item.status === 'ATTENTE_PLAN') {
        needed += dsm.requiredQty;
        affectedItemIds.add(item.id);
      }
    }

    const shortfall = needed - mat.stockActuel;
    if (shortfall > 0) {
      materialAlerts.push({
        materialId: mat.id,
        materialName: mat.name,
        essence: mat.essence,
        dimensions: mat.dimensions,
        unit: mat.unit,
        currentStock: mat.stockActuel,
        neededByPendingItems: Number(needed.toFixed(2)),
        shortfall: Number(shortfall.toFixed(2)),
        affectedItemsCount: affectedItemIds.size,
      });
    }
  }
  materialAlerts.sort((a, b) => b.shortfall - a.shortfall);

  // ── Sort stuck items by worst first ──────────────────────────────────────
  stuckItems.sort((a, b) => b.stuckDays - a.stuckDays);

  // ── Global score ──────────────────────────────────────────────────────────
  const globalScore = projectRisks.length > 0
    ? Math.round(projectRisks.reduce((s, p) => s + p.score, 0) / projectRisks.length)
    : 100;
  const globalGrade = gradeFromScore(globalScore);

  return {
    generatedAt: now.toISOString(),
    projectRisks,
    stuckItems,
    forecasts,
    materialAlerts,
    workload,
    globalScore,
    globalGrade,
  };
}
