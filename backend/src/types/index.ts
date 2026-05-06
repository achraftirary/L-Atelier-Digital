// Types pour le backend - Export des types Prisma
export type {
  Project,
  Unit,
  ProductionItem,
  ProductionStatus,
  Material,
  DebitSheet,
  DebitSheetMaterial,
  Observation,
  ObservationType,
  InventoryItem,
  ProjectRequirement,
} from '@prisma/client';

// Type pour la création de projet
export interface CreateProjectDto {
  name: string;
  clientName: string;
  expectedEndDate?: string;
}

// Type pour la création d'unité
export interface CreateUnitDto {
  unitIdentifier: string;
  internalObservation?: string;
  projectId: string;
}

// Type pour la création d'item de production
export interface CreateProductionItemDto {
  designation: string;
  dimensions: string;
  quantity: number;
  finishing: string;
  unitId: string;
}

// Type pour la mise à jour d'item de production
export interface UpdateProductionItemDto {
  designation?: string;
  dimensions?: string;
  quantity?: number;
  finishing?: string;
  status?: string;
  progressPercentage?: number;
  clientObservation?: string;
  internalObservation?: string;
  reliquat?: number;
}

export interface CreateMaterialDto {
  name: string;
  essence: string;
  dimensions: string;
  stockActuel: number;
  unit: string;
}

export interface UpdateMaterialDto {
  name?: string;
  essence?: string;
  dimensions?: string;
  stockActuel?: number;
  unit?: string;
}

export interface DebitSheetMaterialInput {
  materialId: string;
  requiredQty: number;
}

export interface CreateDebitSheetDto {
  unitId: string;
  productionItemId?: string;
  title: string;
  materials: DebitSheetMaterialInput[];
}

export interface CreateObservationDto {
  content: string;
  isInternal?: boolean;
  imageUrls?: string[];
  unitId?: string;
  type?: 'GENERAL' | 'AFTER_WORK';
}

export interface CreateInventoryItemDto {
  name: string;
  supplier: string;
  reference: string;
  quantityInStock: number;
  unit: string;
}

export interface UpdateInventoryItemDto {
  name?: string;
  supplier?: string;
  reference?: string;
  quantityInStock?: number;
  unit?: string;
}

export interface CreateProjectRequirementDto {
  unitId: string;
  inventoryItemId: string;
  requiredQty: number;
}

export interface UpdateProjectRequirementDto {
  requiredQty?: number;
  receivedQty?: number;
  isReceived?: boolean;
}
