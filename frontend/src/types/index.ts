// Types partagés pour le frontend
export interface Project {
  id: string;
  name: string;
  clientName: string;
  expectedEndDate?: string | null;
  plannedStartDate?: string | null;
  createdAt: string;
  updatedAt?: string;
  units?: Unit[];
}

export interface Unit {
  id: string;
  unitIdentifier: string;
  internalObservation?: string | null;
  projectId: string;
  createdAt: string;
  updatedAt?: string;
  productionItems?: ProductionItem[];
  projectRequirements?: ProjectRequirement[];
}

export enum ProductionStatus {
  ATTENTE_PLAN = 'ATTENTE_PLAN',
  EN_COURS_FABRICATION = 'EN_COURS_FABRICATION',
  TERMINE_USINE = 'TERMINE_USINE',
  LIVRE = 'LIVRE',
  EN_POSE = 'EN_POSE',
}

export interface ProductionItem {
  id: string;
  designation: string;
  dimensions: string;
  quantity: number;
  finishing: string;
  status: ProductionStatus;
  progressPercentage: number;
  reliquat: number;
  clientObservation?: string | null;
  internalObservation?: string | null;
  unitId: string;
  createdAt: string;
  updatedAt?: string;
  observations?: Observation[];
}

export interface Observation {
  id: string;
  content: string;
  isInternal: boolean;
  type?: 'GENERAL' | 'AFTER_WORK';
  imageUrls: string[];
  productionItemId?: string | null;
  unitId?: string | null;
  createdAt: string;
  updatedAt?: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  supplier: string;
  reference: string;
  quantityInStock: number;
  unit: string;
  createdAt: string;
  updatedAt?: string;
}

export interface ProjectRequirement {
  id: string;
  unitId: string;
  inventoryItemId: string;
  requiredQty: number;
  receivedQty: number;
  isReceived: boolean;
  receivedAt?: string | null;
  inventoryItem: InventoryItem;
}

export interface Material {
  id: string;
  name: string;
  essence: string;
  dimensions: string;
  stockActuel: number;
  unit: string;
  createdAt: string;
  updatedAt?: string;
}

export interface DebitSheetMaterial {
  id: string;
  requiredQty: number;
  materialId: string;
  material: Material;
}

export interface DebitSheet {
  id: string;
  title: string;
  unitId: string;
  productionItemId?: string | null;
  materials: DebitSheetMaterial[];
  createdAt: string;
  updatedAt?: string;
}

export interface EfficiencyPoint {
  label: string;
  real: number;
  baseline: number;
}

export interface ProjectEfficiency {
  projectId: string;
  projectName: string;
  totalUnits: number;
  deliveredUnits: number;
  realRate: number;
  baselineNow: number;
  expectedEndDate: string;
  points: EfficiencyPoint[];
}

export interface EfficiencyStatsResponse {
  generatedAt: string;
  globalRate: number;
  totalUnitsGlobal: number;
  deliveredUnitsGlobal: number;
  projects: ProjectEfficiency[];
}

export interface LogisticsProjectStats {
  projectId: string;
  projectName: string;
  totalUnits: number;
  readyUnits: number;
  stockCompletionRate: number;
  missingArticlesCount: number;
  averageReceptionToPoseDelayDays: number | null;
  isReadyToInstall: boolean;
}

export interface LogisticsStatsResponse {
  generatedAt: string;
  globalReadyRate: number;
  totalUnitsGlobal: number;
  readyUnitsGlobal: number;
  projects: LogisticsProjectStats[];
}

export type PredictionRiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface SupplierDelayStats {
  supplier: string;
  historicalSamples: number;
  averageDelayDays: number;
}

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
  riskLevel: PredictionRiskLevel;
  isDelayRisk: boolean;
  message: string;
}

export interface PredictionStatsResponse {
  generatedAt: string;
  globalAverageDelayDays: number;
  suppliers: SupplierDelayStats[];
  alerts: SupplierDelayPrediction[];
  totalAlerts: number;
  riskyAlerts: number;
  healthyAlerts: number;
}

// ─── AI Intelligence types ────────────────────────────────────────────────────

export type RiskGrade = 'A' | 'B' | 'C' | 'D';

export interface ForecastResult {
  projectId: string;
  projectName: string;
  remainingItems: number;
  velocityPerDay: number;
  estimatedDaysLeft: number | null;
  estimatedFinishDate: string | null;
  willMeetDeadline: boolean | null;
  confidence: 'HIGH' | 'MEDIUM' | 'LOW';
}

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
  scheduleGap: number;
  stuckCount: number;
  score: number;
  grade: RiskGrade;
  forecast: ForecastResult | null;
}

export interface StuckItem {
  itemId: string;
  designation: string;
  dimensions: string;
  status: string;
  stuckDays: number;
  projectName: string;
  unitIdentifier: string;
  lastMovedAt: string;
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

export interface IntelligenceResponse {
  generatedAt: string;
  projectRisks: ProjectRisk[];
  stuckItems: StuckItem[];
  forecasts: ForecastResult[];
  materialAlerts: MaterialAlert[];
  workload: WorkloadEntry[];
  globalScore: number;
  globalGrade: RiskGrade;
}

// Labels français pour les statuts
export const StatusLabels: Record<ProductionStatus, string> = {
  [ProductionStatus.ATTENTE_PLAN]: 'Attente Plan',
  [ProductionStatus.EN_COURS_FABRICATION]: 'En Fabrication',
  [ProductionStatus.TERMINE_USINE]: 'Pret pour Pose',
  [ProductionStatus.LIVRE]: 'Livré',
  [ProductionStatus.EN_POSE]: 'En Pose',
};

// Mapping des statuts vers le pourcentage d'avancement
export const StatusProgressMapping: Record<ProductionStatus, number> = {
  [ProductionStatus.ATTENTE_PLAN]: 0,
  [ProductionStatus.EN_COURS_FABRICATION]: 50,
  [ProductionStatus.TERMINE_USINE]: 75,
  [ProductionStatus.LIVRE]: 100,
  [ProductionStatus.EN_POSE]: 100,
};
