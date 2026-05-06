import { Project, ProductionItem, Unit, StatusLabels } from '../types';
import { useEffect, useMemo, useState } from 'react';
import { statsService } from '../services/api.service';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface DashboardProps {
  projects: Project[];
  units: Unit[];
  items: ProductionItem[];
  onBack: () => void;
}

export default function Dashboard({ projects, units, items, onBack }: DashboardProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);
  const [selectedUnitId, setSelectedUnitId] = useState<string | null>(null);
  const [efficiency, setEfficiency] = useState<{
    globalRate: number;
    projects: Array<{
      projectId: string;
      projectName: string;
      realRate: number;
      baselineNow: number;
      points: Array<{ label: string; real: number; baseline: number }>;
    }>;
  } | null>(null);
  const [logistics, setLogistics] = useState<{
    globalReadyRate: number;
    projects: Array<{
      projectId: string;
      projectName: string;
      stockCompletionRate: number;
      missingArticlesCount: number;
      averageReceptionToPoseDelayDays: number | null;
      isReadyToInstall: boolean;
    }>;
  } | null>(null);

  // Filtrer les unités en fonction du projet sélectionné
  const filteredUnits = useMemo(() => {
    if (!selectedProjectId) return units;
    return units.filter(unit => unit.projectId === selectedProjectId);
  }, [selectedProjectId, units]);

  // Filtrer les items en fonction du projet et/ou de l'unité sélectionnée
  const filteredItems = useMemo(() => {
    let result = items;
    
    if (selectedUnitId) {
      result = result.filter(item => item.unitId === selectedUnitId);
    } else if (selectedProjectId) {
      const projectUnits = units.filter(unit => unit.projectId === selectedProjectId);
      const projectUnitIds = projectUnits.map(unit => unit.id);
      result = result.filter(item => projectUnitIds.includes(item.unitId));
    }
    
    return result;
  }, [selectedProjectId, selectedUnitId, items, units]);

  // Calculer les statistiques basées sur les données filtrées
  const totalProjects = selectedProjectId ? 1 : projects.length;
  const totalUnits = selectedUnitId ? 1 : filteredUnits.length;
  const totalItems = filteredItems.length;

  const completedItems = filteredItems.filter((item) => 
    item.status === 'LIVRE' || item.status === 'EN_POSE'
  ).length;

  const inProgressItems = filteredItems.filter((item) =>
    item.status === 'EN_COURS_FABRICATION' || item.status === 'TERMINE_USINE'
  ).length;

  const waitingItems = filteredItems.filter((item) => item.status === 'ATTENTE_PLAN').length;

  const completionRate = filteredItems.length > 0 
    ? Math.round((completedItems / filteredItems.length) * 100) 
    : 0;

  const averageProgress = filteredItems.length > 0
    ? Math.round(filteredItems.reduce((acc, item) => acc + item.progressPercentage, 0) / filteredItems.length)
    : 0;

  // Stats par statut basées sur les items filtrés
  const statsByStatus = filteredItems.reduce((acc, item) => {
    const status = item.status;
    if (!acc[status]) {
      acc[status] = {count: 0, percentage: 0};
    }
    acc[status].count++;
    return acc;
  }, {} as Record<string, {count: number; percentage: number}>);

  Object.keys(statsByStatus).forEach(status => {
    statsByStatus[status].percentage =
       Math.round((statsByStatus[status].count / filteredItems.length) * 100);
  });

  // Récupérer les projets récents (3 derniers) - toujours tous les projets
  const recentProjects = [...projects]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 3);

  // Éléments récents (5 derniers) basés sur les items filtrés
  const recentItems = [...filteredItems]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 5);

  const statusColors: Record<string, string> = {
    ATTENTE_PLAN: 'bg-slate-500',
    EN_COURS_FABRICATION: 'bg-blue-600',
    TERMINE_USINE: 'bg-amber-600',
    LIVRE: 'bg-emerald-600',
    EN_POSE: 'bg-indigo-600',
  };

  // Gérer le changement de projet
  const handleProjectChange = (projectId: string | null) => {
    setSelectedProjectId(projectId);
    setSelectedUnitId(null); // Réinitialiser l'unité quand on change de projet
  };

  // Gérer le changement d'unité
  const handleUnitChange = (unitId: string | null) => {
    setSelectedUnitId(unitId);
  };

  // Réinitialiser les filtres
  const handleResetFilters = () => {
    setSelectedProjectId(null);
    setSelectedUnitId(null);
  };

  useEffect(() => {
    const loadEfficiency = async () => {
      try {
        const res = await statsService.getEfficiency();
        setEfficiency({
          globalRate: res.data.globalRate,
          projects: res.data.projects,
        });
      } catch (error) {
        console.error('Erreur chargement stats efficiency:', error);
      }
    };

    loadEfficiency();

    const loadLogistics = async () => {
      try {
        const res = await statsService.getLogistics();
        setLogistics({
          globalReadyRate: res.data.globalReadyRate,
          projects: res.data.projects,
        });
      } catch (error) {
        console.error('Erreur chargement stats logistics:', error);
      }
    };

    loadLogistics();
  }, []);

  const selectedEfficiencyProject = useMemo(() => {
    if (!efficiency || efficiency.projects.length === 0) return null;
    if (selectedProjectId) {
      return efficiency.projects.find((p) => p.projectId === selectedProjectId) || efficiency.projects[0];
    }
    return efficiency.projects[0];
  }, [efficiency, selectedProjectId]);

  return (
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6">
      {/* Header avec navigation */}
      <div className="max-w-7xl mx-auto mb-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-semibold text-gray-900">
              Dashboard Exécutif
            </h1>
            <p className="text-gray-600 mt-1 text-sm flex items-center gap-2">
              Vue d'ensemble de vos projets et activités
            </p>
          </div>
          <button
            onClick={onBack}
            className="flex items-center gap-2 px-5 py-2.5 bg-white text-gray-700 rounded-md hover:bg-gray-50 font-medium transition-colors shadow-sm border border-gray-200"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Retour au Kanban
          </button>
        </div>

        {/* Filtres de sélection */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
          {/* Filtre par projet */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
              Filtrer par projet
            </label>
            <select
              value={selectedProjectId || ''}
              onChange={(e) => handleProjectChange(e.target.value || null)}
              className="w-full px-4 py-2.5 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 font-medium shadow-sm"
            >
              <option value="">Tous les projets</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.name} - {project.clientName}
                </option>
              ))}
            </select>
          </div>

          {/* Filtre par unité */}
          <div>
            <label className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
              <svg className="w-4 h-4 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
              Filtrer par unité
            </label>
            <select
              value={selectedUnitId || ''}
              onChange={(e) => handleUnitChange(e.target.value || null)}
              disabled={filteredUnits.length === 0}
              className="w-full px-4 py-2.5 rounded-md border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-gray-900 font-medium shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <option value="">Toutes les unités{selectedProjectId ? ' du projet' : ''}</option>
              {filteredUnits.map((unit) => (
                <option key={unit.id} value={unit.id}>
                  {unit.unitIdentifier}
                </option>
              ))}
            </select>
          </div>

          {/* Bouton de réinitialisation */}
          {(selectedProjectId || selectedUnitId) && (
            <div className="flex items-end">
              <button
                onClick={handleResetFilters}
                className="w-full px-5 py-2.5 bg-amber-600 text-white rounded-md font-medium transition-colors shadow-sm hover:bg-amber-700 flex items-center justify-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
                Réinitialiser
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto space-y-6">
      {totalItems === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mb-6">
            <svg className="w-12 h-12 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-xl font-semibold text-gray-600 mb-2">Aucune donnée de production</h3>
          <p className="text-gray-400 text-sm max-w-xs leading-relaxed">
            {selectedProjectId || selectedUnitId
              ? "Aucun élément ne correspond aux filtres sélectionnés."
              : "Commencez par créer des éléments de production dans le tableau Kanban."}
          </p>
        </div>
      ) : (<>
      {/* Cartes statistiques principales */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              </svg>
            </div>
            <div className="text-right">
              <div className="text-3xl font-semibold text-gray-900">{totalProjects}</div>
            </div>
          </div>
          <div className="text-gray-600 font-medium text-sm">Projets actifs</div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 bg-cyan-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-cyan-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
              </svg>
            </div>
            <div className="text-right">
              <div className="text-3xl font-semibold text-gray-900">{totalUnits}</div>
            </div>
          </div>
          <div className="text-gray-600 font-medium text-sm">Unités totales</div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 bg-emerald-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-emerald-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="text-right">
              <div className="text-3xl font-semibold text-gray-900">{completionRate}%</div>
            </div>
          </div>
          <div className="text-gray-600 font-medium text-sm">Taux de complétion</div>
        </div>

        <div className="bg-white rounded-lg p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-3">
            <div className="w-12 h-12 bg-amber-100 rounded-lg flex items-center justify-center">
              <svg className="w-6 h-6 text-amber-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <div className="text-right">
              <div className="text-3xl font-semibold text-gray-900">{totalItems}</div>
            </div>
          </div>
          <div className="text-gray-600 font-medium text-sm">Éléments de production</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Distribution par statut */}
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-5 flex items-center gap-2">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-blue-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 00 2-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
            </div>
            <span>Distribution par statut</span>
          </h3>

          <div className="space-y-4">
            {Object.entries(statsByStatus).map(([status, data]) => (
              <div key={status}>
                <div className="flex justify-between mb-2">
                  <span className="font-medium text-gray-700">
                    {StatusLabels[status as keyof typeof StatusLabels]}
                  </span>
                  <span className="font-semibold text-gray-900">
                    {data.count} <span className="text-gray-500 font-normal text-sm">({data.percentage}%)</span>
                  </span>
                </div>
                <div className="h-3 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${statusColors[status]} transition-all duration-300 rounded-full`}
                    style={{ width: `${data.percentage}%` }}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Progression globale */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-5">
            Progression globale
          </h3>
          
          <div className="relative w-40 h-40 mx-auto mb-6">
            <svg className="transform -rotate-90 w-40 h-40">
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                className="text-gray-200"
              />
              <circle
                cx="80"
                cy="80"
                r="70"
                stroke="currentColor"
                strokeWidth="12"
                fill="none"
                strokeDasharray={`${averageProgress * 4.4} 440`}
                className="text-blue-600 transition-all duration-500"
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="text-center">
                <div className="text-3xl font-semibold text-gray-900">{averageProgress}%</div>
                <div className="text-sm text-gray-600 font-medium">Moyenne</div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex justify-between items-center px-3 py-2 bg-gray-50 rounded">
              <span className="text-gray-700 text-sm">Terminés</span>
              <span className="font-semibold text-gray-900">{completedItems}</span>
            </div>
            <div className="flex justify-between items-center px-3 py-2 bg-gray-50 rounded">
              <span className="text-gray-700 text-sm">En cours</span>
              <span className="font-semibold text-gray-900">{inProgressItems}</span>
            </div>
            <div className="flex justify-between items-center px-3 py-2 bg-gray-50 rounded">
              <span className="text-gray-700 text-sm">En attente</span>
              <span className="font-semibold text-gray-900">{waitingItems}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Performance logistique</h3>
          <p className="text-sm text-gray-600 mb-4">Taux de completion des articles et delais Reception {'->'} Pose terminee.</p>

          <div className="mb-4 inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 text-slate-700 text-sm font-medium">
            Taux global pret a poser: {logistics?.globalReadyRate ?? 0}%
          </div>

          {!logistics || logistics.projects.length === 0 ? (
            <div className="text-sm text-gray-500">Aucune donnee logistique disponible.</div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {logistics.projects.map((p) => (
                <div
                  key={p.projectId}
                  className={`rounded-xl border p-4 ${p.isReadyToInstall ? 'border-emerald-200 bg-emerald-50' : 'border-red-200 bg-red-50'}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold text-gray-900">{p.projectName}</h4>
                    <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${p.isReadyToInstall ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                      {p.isReadyToInstall ? 'Pret a poser' : 'Articles manquants'}
                    </span>
                  </div>
                  <div className="text-sm text-gray-700 space-y-1">
                    <p>Completion stock: <span className="font-semibold">{p.stockCompletionRate}%</span></p>
                    <p>Articles manquants: <span className="font-semibold">{p.missingArticlesCount}</span></p>
                    <p>
                      Delai moyen Reception {'->'} Pose: <span className="font-semibold">{p.averageReceptionToPoseDelayDays ?? '-'} jours</span>
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-2 bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Prevu vs Realise</h3>
          <p className="text-sm text-gray-600 mb-4">
            Comparaison entre la baseline theorique et la progression reelle des unites livrees.
          </p>

          {selectedEfficiencyProject ? (
            <>
              <div className="flex flex-wrap gap-3 mb-4 text-sm">
                <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 font-medium">
                  Projet: {selectedEfficiencyProject.projectName}
                </span>
                <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 font-medium">
                  Reel: {selectedEfficiencyProject.realRate}%
                </span>
                <span className="px-3 py-1 rounded-full bg-amber-100 text-amber-800 font-medium">
                  Theorique: {selectedEfficiencyProject.baselineNow}%
                </span>
              </div>

              <div className="h-72 w-full">
                <ResponsiveContainer>
                  <LineChart data={selectedEfficiencyProject.points} margin={{ top: 8, right: 20, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="label" />
                    <YAxis domain={[0, 100]} tickFormatter={(v) => `${v}%`} />
                    <Tooltip formatter={(value: number) => `${value}%`} />
                    <Legend />
                    <Line type="monotone" dataKey="baseline" name="Theorique" stroke="#f59e0b" strokeWidth={2} dot={false} />
                    <Line type="monotone" dataKey="real" name="Reel" stroke="#2563eb" strokeWidth={3} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </>
          ) : (
            <div className="text-sm text-gray-500">Aucune donnee d'efficacite disponible.</div>
          )}
        </div>

        {/* Projets récents */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <div className="w-10 h-10 bg-emerald-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-emerald-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <span>Projets récents</span>
          </h3>

          <div className="space-y-3">
            {recentProjects.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 text-sm">Aucun projet</p>
              </div>
            ) : (
              recentProjects.map((project) => (
                <div
                  key={project.id}
                  className="p-4 bg-gray-50 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">
                        {project.name}
                      </div>
                      <div className="text-sm text-gray-600 mt-0.5">
                        {project.clientName}
                      </div>
                    </div>
                    <div className="bg-emerald-600 text-white px-2.5 py-1 rounded-full text-xs font-medium">
                      {project.units?.length || 0} unité{(project.units?.length || 0) > 1 ? 's' : ''}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Activité récente */}
        <div className="bg-white rounded-lg shadow-sm p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <div className="w-10 h-10 bg-cyan-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-cyan-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            </div>
            <span>Activité récente</span>
          </h3>

          <div className="space-y-3">
            {recentItems.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-gray-500 text-sm">Aucune activité</p>
              </div>
            ) : (
              recentItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 bg-gray-50 rounded-lg border border-gray-200"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 text-sm truncate">
                        {item.designation}
                      </div>
                      <div className="text-xs text-gray-600 mt-0.5 flex items-center gap-1">
                        <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
                        </svg>
                        {item.dimensions}
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <span
                        className={`px-2.5 py-1 rounded-full text-xs font-medium text-white ${
                          statusColors[item.status]
                        } whitespace-nowrap`}
                      >
                        {item.progressPercentage}%
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
      </>)}
      </div>
    </div>
  );
}
