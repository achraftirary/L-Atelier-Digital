import { useState, useEffect } from 'react';
import { Project, Unit, ProductionItem } from '../types';
import { unitService, productionItemService } from '../services/api.service';
import UnitModal from './UnitModal';
import ProductionItemModal from './ProductionItemModal';

interface ProjectManagementProps {
  project: Project;
  onClose: () => void;
  onUpdate: () => void;
  onEdit: (project: Project) => void;
  onDelete: () => void;
}

export default function ProjectManagement({
  project,
  onClose,
  onUpdate,
  onEdit,
  onDelete,
}: ProjectManagementProps) {
  const [units, setUnits] = useState<Unit[]>([]);
  const [allUnits, setAllUnits] = useState<Unit[]>([]);
  const [items, setItems] = useState<ProductionItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [isUnitModalOpen, setIsUnitModalOpen] = useState(false);
  const [isItemModalOpen, setIsItemModalOpen] = useState(false);
  const [editingUnit, setEditingUnit] = useState<Unit | null>(null);
  const [editingItem, setEditingItem] = useState<ProductionItem | null>(null);

  useEffect(() => {
    loadProjectData();
  }, [project.id]);

  const loadProjectData = async () => {
    try {
      setLoading(true);
      const [unitsRes, itemsRes] = await Promise.all([
        unitService.getAll(),
        productionItemService.getAll(),
      ]);

      // Filtrer les unités de ce projet
      const projectUnits = unitsRes.data.filter((u: Unit) => u.projectId === project.id);
      setUnits(projectUnits);
      setAllUnits(unitsRes.data);

      // Filtrer les items des unités de ce projet
      const unitIds = projectUnits.map((u: Unit) => u.id);
      const projectItems = itemsRes.data.filter((item: ProductionItem) =>
        unitIds.includes(item.unitId)
      );
      setItems(projectItems);
    } catch (error) {
      console.error('Erreur lors du chargement des données du projet:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateUnit = async (data: { unitIdentifier: string; internalObservation?: string }) => {
    try {
      await unitService.create({ ...data, projectId: project.id });
      await loadProjectData();
      onUpdate();
      setIsUnitModalOpen(false);
    } catch (error) {
      console.error('Erreur lors de la création de l\'unité:', error);
      alert('Erreur lors de la création de l\'unité');
    }
  };

  const handleUpdateUnit = async (data: { unitIdentifier: string; internalObservation?: string }) => {
    if (!editingUnit) return;

    try {
      await unitService.update(editingUnit.id, data);
      await loadProjectData();
      onUpdate();
      setIsUnitModalOpen(false);
      setEditingUnit(null);
    } catch (error) {
      console.error('Erreur lors de la modification de l\'unité:', error);
      alert('Erreur lors de la modification de l\'unité');
    }
  };

  const handleDeleteUnit = async () => {
    if (!editingUnit) return;

    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette unité et tous ses éléments de production ?')) {
      try {
        await unitService.delete(editingUnit.id);
        await loadProjectData();
        onUpdate();
        setIsUnitModalOpen(false);
        setEditingUnit(null);
      } catch (error) {
        console.error('Erreur lors de la suppression de l\'unité:', error);
        alert('Erreur lors de la suppression de l\'unité');
      }
    }
  };

  const handleSaveItem = async (data: any) => {
    try {
      if (editingItem) {
        await productionItemService.update(editingItem.id, data);
      } else {
        await productionItemService.create(data);
      }
      await loadProjectData();
      onUpdate();
      setIsItemModalOpen(false);
      setEditingItem(null);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde de l\'item:', error);
      alert('Erreur lors de la sauvegarde de l\'élément');
    }
  };

  const handleDeleteItem = async () => {
    if (!editingItem) return;

    if (window.confirm('Êtes-vous sûr de vouloir supprimer cet élément ?')) {
      try {
        await productionItemService.delete(editingItem.id);
        await loadProjectData();
        onUpdate();
        setIsItemModalOpen(false);
        setEditingItem(null);
      } catch (error) {
        console.error('Erreur lors de la suppression de l\'item:', error);
        alert('Erreur lors de la suppression de l\'élément');
      }
    }
  };

  const handleDeleteProject = () => {
    if (window.confirm(`Êtes-vous sûr de vouloir supprimer le projet "${project.name}" et toutes ses unités et éléments ?`)) {
      onDelete();
    }
  };

  const getUnitItems = (unitId: string) => {
    return items.filter((item) => item.unitId === unitId);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-gray-50 flex items-center justify-center z-40">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600 text-lg">Chargement du projet...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-gray-50 z-40 overflow-y-auto">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 sticky top-0 z-50 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                title="Retour à la liste des projets"
              >
                <svg className="w-6 h-6 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
                </svg>
              </button>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">{project.name}</h1>
                <p className="text-gray-600">{project.clientName}</p>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => onEdit(project)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                </svg>
                Modifier le projet
              </button>
              <button
                onClick={handleDeleteProject}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors flex items-center gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Supprimer
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-8 w-8 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div className="ml-5">
                <p className="text-gray-500 text-sm font-medium">Unités</p>
                <p className="text-2xl font-bold text-gray-900">{units.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-8 w-8 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </div>
              <div className="ml-5">
                <p className="text-gray-500 text-sm font-medium">Éléments de production</p>
                <p className="text-2xl font-bold text-gray-900">{items.length}</p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <svg className="h-8 w-8 text-cyan-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div className="ml-5">
                <p className="text-gray-500 text-sm font-medium">Progression moyenne</p>
                <p className="text-2xl font-bold text-gray-900">
                  {items.length > 0
                    ? Math.round(items.reduce((acc, item) => acc + item.progressPercentage, 0) / items.length)
                    : 0}%
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Unités */}
        <div className="bg-white rounded-lg shadow mb-8">
          <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
            <h2 className="text-xl font-bold text-gray-900">Unités du projet</h2>
            <button
              onClick={() => {
                setEditingUnit(null);
                setIsUnitModalOpen(true);
              }}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors flex items-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Nouvelle unité
            </button>
          </div>

          <div className="p-6">
            {units.length === 0 ? (
              <div className="text-center py-12">
                <svg
                  className="mx-auto h-12 w-12 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                  />
                </svg>
                <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune unité</h3>
                <p className="mt-1 text-sm text-gray-500">
                  Commencez par créer une unité (villa, appartement, etc.)
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {units.map((unit) => {
                  const unitItems = getUnitItems(unit.id);
                  return (
                    <div
                      key={unit.id}
                      className="border border-gray-200 rounded-lg p-4 hover:border-blue-300 transition-colors"
                    >
                      <div className="flex justify-between items-start mb-3">
                        <div>
                          <h3 className="text-lg font-semibold text-gray-900">{unit.unitIdentifier}</h3>
                          {unit.internalObservation && (
                            <p className="text-sm text-red-600 mt-1">
                              🔒 Observation interne: {unit.internalObservation}
                            </p>
                          )}
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => unitService.downloadReport(unit.id)}
                            className="px-3 py-1.5 bg-green-600 text-white rounded hover:bg-green-700 text-sm font-medium transition-colors"
                          >
                            📄 PDF
                          </button>
                          <button
                            onClick={() => {
                              setEditingUnit(unit);
                              setIsUnitModalOpen(true);
                            }}
                            className="px-3 py-1.5 bg-blue-600 text-white rounded hover:bg-blue-700 text-sm font-medium transition-colors"
                          >
                            ✏️ Modifier
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 pt-3 border-t border-gray-200">
                        <div className="flex justify-between items-center mb-2">
                          <p className="text-sm font-medium text-gray-700">
                            Éléments de production ({unitItems.length})
                          </p>
                          <button
                            onClick={() => {
                              setEditingItem({
                                id: '',
                                designation: '',
                                dimensions: '',
                                quantity: 1,
                                finishing: '',
                                status: 'ATTENTE_PLAN' as any,
                                progressPercentage: 0,
                                reliquat: 0,
                                unitId: unit.id,
                                createdAt: '',
                              });
                              setIsItemModalOpen(true);
                            }}
                            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                          >
                            + Ajouter un élément
                          </button>
                        </div>

                        {unitItems.length > 0 ? (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                            {unitItems.map((item) => (
                              <div
                                key={item.id}
                                className="flex justify-between items-center p-2 bg-gray-50 rounded text-sm"
                              >
                                <div>
                                  <p className="font-medium text-gray-900">{item.designation}</p>
                                  <p className="text-xs text-gray-500">
                                    {item.dimensions} • Qté: {item.quantity} • {item.finishing}
                                  </p>
                                </div>
                                <button
                                  onClick={() => {
                                    setEditingItem(item);
                                    setIsItemModalOpen(true);
                                  }}
                                  className="text-blue-600 hover:text-blue-700"
                                >
                                  ✏️
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-gray-500 italic">Aucun élément</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modals */}
      <UnitModal
        isOpen={isUnitModalOpen}
        onClose={() => {
          setIsUnitModalOpen(false);
          setEditingUnit(null);
        }}
        onSave={editingUnit ? handleUpdateUnit : handleCreateUnit}
        onDelete={editingUnit ? handleDeleteUnit : undefined}
        unit={editingUnit}
      />

      <ProductionItemModal
        isOpen={isItemModalOpen}
        onClose={() => {
          setIsItemModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveItem}
        onDelete={editingItem && editingItem.id ? handleDeleteItem : undefined}
        item={editingItem}
        units={allUnits}
        projects={[project]}
      />
    </div>
  );
}
