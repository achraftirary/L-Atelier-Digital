import axios from 'axios';
import {
  Project,
  Unit,
  ProductionItem,
  ProductionStatus,
  Observation,
  Material,
  DebitSheet,
  EfficiencyStatsResponse,
  InventoryItem,
  ProjectRequirement,
  LogisticsStatsResponse,
  PredictionStatsResponse,
  IntelligenceResponse,
} from '../types';

const API_BASE_URL = '/api';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Attach JWT token to every request from this instance
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('atelier_token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// ========== PROJECTS ==========
export const projectService = {
  getAll: () => api.get<Project[]>('/projects'),
  getById: (id: string) => api.get<Project>(`/projects/${id}`),
  create: (data: { name: string; clientName: string; expectedEndDate?: string }) => api.post<Project>('/projects', data),
  update: (id: string, data: Partial<Project>) => api.put<Project>(`/projects/${id}`, data),
  delete: (id: string) => api.delete(`/projects/${id}`),
  downloadReport: async (id: string) => {
    const resp = await api.get(`/projects/${id}/report`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([resp.data], { type: 'application/pdf' }));
    const a = document.createElement('a'); a.href = url; a.download = `rapport-projet.pdf`; a.click();
    URL.revokeObjectURL(url);
  },
  downloadReportExcel: async (id: string) => {
    const resp = await api.get(`/projects/${id}/report-excel`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([resp.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const a = document.createElement('a'); a.href = url; a.download = `rapport-projet.xlsx`; a.click();
    URL.revokeObjectURL(url);
  },
};

// ========== UNITS ==========
export const unitService = {
  getAll: () => api.get<Unit[]>('/units'),
  getById: (id: string) => api.get<Unit>(`/units/${id}`),
  create: (data: { unitIdentifier: string; projectId: string }) => api.post<Unit>('/units', data),
  update: (id: string, data: Partial<Unit>) => api.put<Unit>(`/units/${id}`, data),
  delete: (id: string) => api.delete(`/units/${id}`),
  getProductionItems: (unitId: string) => api.get<ProductionItem[]>(`/units/${unitId}/production-items`),
  downloadReport: async (id: string) => {
    const resp = await api.get(`/units/${id}/report`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([resp.data], { type: 'application/pdf' }));
    const a = document.createElement('a'); a.href = url; a.download = `rapport-unite.pdf`; a.click();
    URL.revokeObjectURL(url);
  },
  downloadReportExcel: async (id: string) => {
    const resp = await api.get(`/units/${id}/report-excel`, { responseType: 'blob' });
    const url = URL.createObjectURL(new Blob([resp.data], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    const a = document.createElement('a'); a.href = url; a.download = `rapport-unite.xlsx`; a.click();
    URL.revokeObjectURL(url);
  },
};

// ========== PRODUCTION ITEMS ==========
export const productionItemService = {
  getAll: () => api.get<ProductionItem[]>('/production-items'),
  getById: (id: string) => api.get<ProductionItem>(`/production-items/${id}`),
  create: (data: {
    designation: string;
    dimensions: string;
    quantity: number;
    finishing: string;
    unitId: string;
  }) => api.post<ProductionItem>('/production-items', data),
  update: (id: string, data: Partial<ProductionItem>) => 
    api.put<ProductionItem>(`/production-items/${id}`, data),
  updateStatus: (id: string, status: ProductionStatus, force = false) => 
    api.patch<ProductionItem>(`/production-items/${id}/status`, { status, force }),
  delete: (id: string) => api.delete(`/production-items/${id}`),
};

// ========== OBSERVATIONS ==========
export const observationService = {
  getByProductionItem: (itemId: string) =>
    api.get<Observation[]>(`/production-items/${itemId}/observations`),
  create: (
    itemId: string,
    data: { content: string; isInternal?: boolean; imageUrls?: string[]; unitId?: string; type?: 'GENERAL' | 'AFTER_WORK' }
  ) => api.post<Observation>(`/production-items/${itemId}/observations`, data),
  delete: (id: string) => api.delete(`/production-items/observations/${id}`),
  getByUnit: (unitId: string) => api.get<Observation[]>(`/units/${unitId}/observations`),
  createForUnit: (
    unitId: string,
    data: { content: string; isInternal?: boolean; imageUrls: string[]; type?: 'AFTER_WORK' | 'GENERAL' }
  ) => api.post<Observation>(`/units/${unitId}/observations`, data),
};

// ========== INVENTORY ITEMS (Transit Stock) ==========
export const inventoryItemService = {
  getAll: () => api.get<InventoryItem[]>('/inventory-items'),
  create: (data: {
    name: string;
    supplier: string;
    reference: string;
    quantityInStock: number;
    unit: string;
  }) => api.post<InventoryItem>('/inventory-items', data),
  update: (id: string, data: Partial<InventoryItem>) => api.put<InventoryItem>(`/inventory-items/${id}`, data),
  delete: (id: string) => api.delete(`/inventory-items/${id}`),
};

// ========== PROJECT REQUIREMENTS ==========
export const projectRequirementService = {
  getByUnit: (unitId: string) => api.get<ProjectRequirement[]>(`/project-requirements/unit/${unitId}`),
  create: (data: {
    unitId: string;
    inventoryItemId: string;
    requiredQty: number;
  }) => api.post<ProjectRequirement>('/project-requirements', data),
  update: (id: string, data: Partial<ProjectRequirement>) => api.put<ProjectRequirement>(`/project-requirements/${id}`, data),
  receive: (id: string) => api.post<ProjectRequirement>(`/project-requirements/${id}/receive`),
  delete: (id: string) => api.delete(`/project-requirements/${id}`),
};

// ========== MATERIALS ==========
export const materialService = {
  getAll: () => api.get<Material[]>('/materials'),
  create: (data: {
    name: string;
    essence: string;
    dimensions: string;
    stockActuel: number;
    unit: string;
  }) => api.post<Material>('/materials', data),
  update: (id: string, data: Partial<Material>) => api.put<Material>(`/materials/${id}`, data),
  delete: (id: string) => api.delete(`/materials/${id}`),
};

// ========== DEBIT SHEETS ==========
export const debitSheetService = {
  getByUnit: (unitId: string) => api.get<DebitSheet[]>(`/debit-sheets/unit/${unitId}`),
  create: (data: {
    unitId: string;
    productionItemId?: string;
    title: string;
    materials: Array<{ materialId: string; requiredQty: number }>;
  }) => api.post<DebitSheet>('/debit-sheets', data),
  update: (
    id: string,
    data: { title?: string; materials?: Array<{ materialId: string; requiredQty: number }> }
  ) => api.put<DebitSheet>(`/debit-sheets/${id}`, data),
  delete: (id: string) => api.delete(`/debit-sheets/${id}`),
};

// ========== STATS ==========
export const statsService = {
  getEfficiency: () => api.get<EfficiencyStatsResponse>('/stats/efficiency'),
  getLogistics: () => api.get<LogisticsStatsResponse>('/stats/logistics'),
  getPredictions: () => api.get<PredictionStatsResponse>('/stats/predictions'),
  getIntelligence: () => api.get<IntelligenceResponse>('/stats/intelligence'),
};

export default api;
