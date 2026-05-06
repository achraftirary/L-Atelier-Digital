import { useState, useEffect, useMemo } from 'react';
import { Observation, ProductionItem, ProductionStatus, Unit, Project } from '../types';
import { observationService, unitService } from '../services/api.service';
import ImageUploadField from './ImageUploadField';
import FinishChecklist from './FinishChecklist';
import { addPendingAction } from '../services/offlineQueue.service';

interface ProductionItemModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: any) => void;
  onDelete?: () => void;
  item?: ProductionItem | null;
  units: Unit[];
  projects: Project[];
  onUnitCreated?: () => void;
  onOfflineQueued?: () => void;
}

export default function ProductionItemModal({
  isOpen,
  onClose,
  onSave,
  onDelete,
  item,
  units,
  projects,
  onUnitCreated,
  onOfflineQueued,
}: ProductionItemModalProps) {
  const [selectedProjectId, setSelectedProjectId] = useState<string>('');
  const [showNewUnit, setShowNewUnit] = useState(false);
  const [newUnitName, setNewUnitName] = useState('');
  const [isCreatingUnit, setIsCreatingUnit] = useState(false);
  const [observations, setObservations] = useState<Observation[]>([]);
  const [observationContent, setObservationContent] = useState('');
  const [observationIsInternal, setObservationIsInternal] = useState(true);
  const [observationImages, setObservationImages] = useState<string[]>([]);
  const [isSavingObservation, setIsSavingObservation] = useState(false);
  const [proofNote, setProofNote] = useState('');
  const [proofImages, setProofImages] = useState<string[]>([]);
  const [proofIsInternal, setProofIsInternal] = useState(true);
  const [isSavingProof, setIsSavingProof] = useState(false);
  const [hasExistingAfterWorkProof, setHasExistingAfterWorkProof] = useState(false);
  const [isOnline, setIsOnline] = useState<boolean>(typeof navigator === 'undefined' ? true : navigator.onLine);
  const [offlineQueueNotice, setOfflineQueueNotice] = useState('');
  const [formData, setFormData] = useState({
    designation: '',
    dimensions: '',
    quantity: 1,
    finishing: '',
    status: ProductionStatus.ATTENTE_PLAN,
    clientObservation: '',
    internalObservation: '',
    reliquat: 0,
    unitId: '',
  });

  // Filtrer les unités par projet sélectionné
  const filteredUnits = useMemo(() => {
    if (!selectedProjectId) return [];
    return units.filter(unit => unit.projectId === selectedProjectId);
  }, [selectedProjectId, units]);

  useEffect(() => {
    if (item) {
      // Trouver le projet de l'unité de l'item
      const unit = units.find(u => u.id === item.unitId);
      if (unit) {
        setSelectedProjectId(unit.projectId);
      }
      setFormData({
        designation: item.designation,
        dimensions: item.dimensions,
        quantity: item.quantity,
        finishing: item.finishing,
        status: item.status,
        clientObservation: item.clientObservation || '',
        internalObservation: item.internalObservation || '',
        reliquat: item.reliquat,
        unitId: item.unitId,
      });
    } else {
      setSelectedProjectId(projects[0]?.id || '');
      setFormData({
        designation: '',
        dimensions: '',
        quantity: 1,
        finishing: '',
        status: ProductionStatus.ATTENTE_PLAN,
        clientObservation: '',
        internalObservation: '',
        reliquat: 0,
        unitId: '',
      });
    }
  }, [item, units, projects, isOpen]);

  useEffect(() => {
    const loadObservations = async () => {
      if (!item?.id || !isOpen) {
        setObservations([]);
        return;
      }
      try {
        const res = await observationService.getByProductionItem(item.id);
        setObservations(res.data);
      } catch (error) {
        console.error('Erreur chargement observations:', error);
      }
    };

    loadObservations();
  }, [item?.id, isOpen]);

  useEffect(() => {
    const loadUnitProofs = async () => {
      const unitId = formData.unitId || item?.unitId;
      if (!unitId || !isOpen) {
        setHasExistingAfterWorkProof(false);
        return;
      }
      try {
        const res = await observationService.getByUnit(unitId);
        const hasProof = res.data.some(
          (obs) => obs.type === 'AFTER_WORK' && obs.imageUrls.length > 0 && obs.content.trim().length > 0
        );
        setHasExistingAfterWorkProof(hasProof);
      } catch (error) {
        console.error('Erreur chargement preuves unite:', error);
      }
    };

    loadUnitProofs();
  }, [formData.unitId, item?.unitId, isOpen]);

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  const handleCreateUnit = async () => {
    if (!newUnitName.trim() || !selectedProjectId) return;
    setIsCreatingUnit(true);
    try {
      const response = await unitService.create({ unitIdentifier: newUnitName.trim(), projectId: selectedProjectId });
      setFormData(prev => ({ ...prev, unitId: response.data.id }));
      setShowNewUnit(false);
      setNewUnitName('');
      onUnitCreated?.();
    } catch (error) {
      console.error('Erreur création unité:', error);
      alert('Erreur lors de la création de l\'unité');
    } finally {
      setIsCreatingUnit(false);
    }
  };

  // Réinitialiser l'unité quand le projet change
  const handleProjectChange = (projectId: string) => {
    setSelectedProjectId(projectId);
    setFormData({ ...formData, unitId: '' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void (async () => {
      // Auto-save pending multimedia observation before closing
      if (item?.id && (observationContent.trim() || observationImages.length > 0)) {
        const content = observationContent.trim() || '📷 Photo(s) ajoutée(s)';
        try {
          setIsSavingObservation(true);
          const res = await observationService.create(item.id, {
            content,
            isInternal: observationIsInternal,
            imageUrls: observationImages,
            unitId: item.unitId,
            type: 'GENERAL',
          });
          setObservations((prev) => [res.data, ...prev]);
          setObservationContent('');
          setObservationImages([]);
        } catch (err: unknown) {
          const e = err as { response?: { data?: { error?: string } }; message?: string };
          const msg = e.response?.data?.error ?? e.message ?? 'Erreur inconnue';
          alert(`Impossible de sauvegarder les photos : ${msg}`);
          setIsSavingObservation(false);
          return;
        }
        setIsSavingObservation(false);
      }

      const completionStatus =
        formData.status === ProductionStatus.LIVRE || formData.status === ProductionStatus.EN_POSE;

      // Save after-work proof if the user filled it in (optional — never blocks saving)
      if (completionStatus && proofNote.trim().length > 0 && proofImages.length > 0) {
        const unitId = formData.unitId || item?.unitId;
        if (unitId) {
          if (!isOnline && item?.id) {
            await addPendingAction('CREATE_UNIT_OBSERVATION', {
              unitId,
              data: {
                content: proofNote.trim(),
                imageUrls: proofImages,
                isInternal: proofIsInternal,
                type: 'AFTER_WORK',
              },
            });
          } else if (isOnline) {
            try {
              setIsSavingProof(true);
              await observationService.createForUnit(unitId, {
                content: proofNote.trim(),
                imageUrls: proofImages,
                isInternal: proofIsInternal,
                type: 'AFTER_WORK',
              });
              setHasExistingAfterWorkProof(true);
            } catch (error) {
              console.error('Erreur sauvegarde preuve de pose:', error);
            } finally {
              setIsSavingProof(false);
            }
          }
        }
      }

      if (!isOnline && completionStatus && item?.id) {
        await addPendingAction('UPDATE_PRODUCTION_ITEM', {
          itemId: item.id,
          data: {
            designation: formData.designation,
            dimensions: formData.dimensions,
            quantity: formData.quantity,
            finishing: formData.finishing,
            status: formData.status,
            progressPercentage: formData.status === ProductionStatus.ATTENTE_PLAN
              ? 0
              : formData.status === ProductionStatus.EN_COURS_FABRICATION
              ? 50
              : formData.status === ProductionStatus.TERMINE_USINE
              ? 75
              : 100,
            clientObservation: formData.clientObservation,
            internalObservation: formData.internalObservation,
            reliquat: formData.reliquat,
            unitId: formData.unitId,
          },
        });
        setOfflineQueueNotice('En attente de synchro');
        onOfflineQueued?.();
        setTimeout(() => { onClose(); }, 700);
        return;
      }

      onSave(formData);
    })();
  };

  const handleAddObservation = async () => {
    if (!item?.id) {
      alert('Enregistrez d abord l element pour ajouter des observations multimedia.');
      return;
    }
    if (!observationContent.trim()) {
      alert('Le texte de l observation est requis.');
      return;
    }

    try {
      setIsSavingObservation(true);
      const res = await observationService.create(item.id, {
        content: observationContent.trim(),
        isInternal: observationIsInternal,
        imageUrls: observationImages,
        unitId: item.unitId,
        type: 'GENERAL',
      });
      setObservations((prev) => [res.data, ...prev]);
      setObservationContent('');
      setObservationIsInternal(true);
      setObservationImages([]);
    } catch (error) {
      console.error('Erreur ajout observation:', error);
      alert('Erreur lors de l ajout de l observation');
    } finally {
      setIsSavingObservation(false);
    }
  };

  const handleDeleteObservation = async (observationId: string) => {
    if (!window.confirm('Supprimer cette observation ?')) return;
    try {
      await observationService.delete(observationId);
      setObservations((prev) => prev.filter((obs) => obs.id !== observationId));
    } catch (error) {
      console.error('Erreur suppression observation:', error);
      alert('Erreur lors de la suppression de l observation');
    }
  };

  if (!isOpen) return null;

  const completionStatus =
    formData.status === ProductionStatus.LIVRE || formData.status === ProductionStatus.EN_POSE;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white">
          <h2 className="text-xl font-bold text-gray-900">
            {item ? 'Modifier l\'élément' : 'Nouvel élément de production'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Désignation *
              </label>
              <input
                type="text"
                value={formData.designation}
                onChange={(e) => setFormData({ ...formData, designation: e.target.value })}
                placeholder="Ex: MSB PARENTS"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Dimensions *
              </label>
              <input
                type="text"
                value={formData.dimensions}
                onChange={(e) => setFormData({ ...formData, dimensions: e.target.value })}
                placeholder="Ex: 14308018"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Quantité *
              </label>
              <input
                type="number"
                min="1"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Finition *
              </label>
              <input
                type="text"
                value={formData.finishing}
                onChange={(e) => setFormData({ ...formData, finishing: e.target.value })}
                placeholder="Ex: LAQUE"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Reliquat
              </label>
              <input
                type="number"
                min="0"
                value={formData.reliquat}
                onChange={(e) => setFormData({ ...formData, reliquat: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Statut *
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value as ProductionStatus })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value={ProductionStatus.ATTENTE_PLAN}>Attente Plan</option>
                <option value={ProductionStatus.EN_COURS_FABRICATION}>En Fabrication</option>
                <option value={ProductionStatus.TERMINE_USINE}>Pret pour Pose</option>
                <option value={ProductionStatus.LIVRE}>Termine</option>
                <option value={ProductionStatus.EN_POSE}>Pose terminee</option>
              </select>
            </div>

            <FinishChecklist
              enabled={completionStatus}
              note={proofNote}
              images={proofImages}
              isInternal={proofIsInternal}
              hasExistingProof={hasExistingAfterWorkProof}
              saving={isSavingProof}
              onNoteChange={setProofNote}
              onImagesChange={setProofImages}
              onInternalChange={setProofIsInternal}
            />

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Projet *
              </label>
              <select
                value={selectedProjectId}
                onChange={(e) => handleProjectChange(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">-- Sélectionner un projet --</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.name} - {project.clientName}
                  </option>
                ))}
              </select>
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Unité *
              </label>
              <select
                value={formData.unitId}
                onChange={(e) => setFormData({ ...formData, unitId: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
                required
                disabled={!selectedProjectId}
              >
                <option value="">
                  {!selectedProjectId 
                    ? '-- Sélectionner d\'abord un projet --' 
                    : filteredUnits.length === 0
                    ? '-- Aucune unité (créez-en une ci-dessous) --'
                    : '-- Sélectionner une unité --'}
                </option>
                {filteredUnits.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.unitIdentifier}
                  </option>
                ))}
              </select>
              {selectedProjectId && (
                <div className="mt-2">
                  {!showNewUnit ? (
                    <button
                      type="button"
                      onClick={() => setShowNewUnit(true)}
                      className="text-blue-600 text-sm hover:text-blue-700 font-medium flex items-center gap-1 transition-colors"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                      </svg>
                      Nouvelle unité
                    </button>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={newUnitName}
                        onChange={(e) => setNewUnitName(e.target.value)}
                        placeholder="Ex: Appartement A1"
                        className="flex-1 px-3 py-1.5 border border-blue-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                        autoFocus
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') { e.preventDefault(); handleCreateUnit(); }
                          if (e.key === 'Escape') { setShowNewUnit(false); setNewUnitName(''); }
                        }}
                      />
                      <button
                        type="button"
                        onClick={handleCreateUnit}
                        disabled={!newUnitName.trim() || isCreatingUnit}
                        className="px-3 py-1.5 bg-blue-600 text-white rounded-lg text-sm hover:bg-blue-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      >
                        {isCreatingUnit ? '…' : 'Créer'}
                      </button>
                      <button
                        type="button"
                        onClick={() => { setShowNewUnit(false); setNewUnitName(''); }}
                        className="px-3 py-1.5 border border-gray-300 text-gray-600 rounded-lg text-sm hover:bg-gray-50 transition-colors"
                      >
                        ✕
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Observation client
              </label>
              <textarea
                value={formData.clientObservation}
                onChange={(e) => setFormData({ ...formData, clientObservation: e.target.value })}
                placeholder="Visible dans les rapports PDF..."
                rows={2}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Observation interne
                <span className="text-red-600 text-xs ml-2">(Confidentiel - Non visible dans les PDFs)</span>
              </label>
              <textarea
                value={formData.internalObservation}
                onChange={(e) => setFormData({ ...formData, internalObservation: e.target.value })}
                placeholder="Notes internes confidentielles..."
                rows={2}
                className="w-full px-4 py-2 border border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 bg-red-50"
              />
            </div>

            <div className="col-span-2 border-t border-gray-200 pt-4 mt-2">
              <h3 className="text-base font-semibold text-gray-900 mb-3">Observations multimedia (PWA ready)</h3>
              {!item?.id && (
                <p className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3 mb-3">
                  Enregistrez d abord cet element pour activer l ajout de photos terrain.
                </p>
              )}

              <div className="space-y-3">
                <textarea
                  value={observationContent}
                  onChange={(e) => setObservationContent(e.target.value)}
                  placeholder="Ex: Malfacon detectee sur le chant gauche / fin de pose validee"
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />

                <label className="inline-flex items-center gap-2 text-sm text-gray-700">
                  <input
                    type="checkbox"
                    checked={observationIsInternal}
                    onChange={(e) => setObservationIsInternal(e.target.checked)}
                  />
                  Observation interne (jamais exposee au reporting client)
                </label>

                <ImageUploadField imageUrls={observationImages} onChange={setObservationImages} />

                <button
                  type="button"
                  onClick={handleAddObservation}
                  disabled={!item?.id || isSavingObservation}
                  className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isSavingObservation ? 'Ajout...' : 'Ajouter observation'}
                </button>
              </div>

              {observations.length > 0 && (
                <div className="mt-4 space-y-3">
                  {observations.map((obs) => (
                    <div key={obs.id} className="border border-gray-200 rounded-lg p-3 bg-gray-50">
                      <div className="flex justify-between items-start gap-3">
                        <div>
                          <p className="text-sm text-gray-900 whitespace-pre-line">{obs.content}</p>
                          <p className="text-xs text-gray-500 mt-1">
                            {obs.isInternal ? 'Interne' : 'Client'} - {new Date(obs.createdAt).toLocaleString('fr-FR')}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleDeleteObservation(obs.id)}
                          className="text-xs text-red-600 hover:text-red-700"
                        >
                          Supprimer
                        </button>
                      </div>
                      {obs.imageUrls.length > 0 && (
                        <div className="grid grid-cols-3 gap-2 mt-3">
                          {obs.imageUrls.map((url, idx) => (
                            <img key={`${obs.id}-${idx}`} src={url} alt="Observation" className="w-full h-20 object-cover rounded border border-gray-200" />
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            {item && onDelete && (
              <button
                type="button"
                onClick={onDelete}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium transition-colors"
              >
                Supprimer
              </button>
            )}
            <div className="flex-1"></div>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 font-medium transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors"
            >
              {item ? 'Enregistrer' : 'Créer'}
            </button>
          </div>

          {!isOnline && completionStatus && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
              Mode hors ligne actif: en cliquant sur Terminer, les donnees seront stockees localement et synchronisees automatiquement.
            </p>
          )}

          {offlineQueueNotice && (
            <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
              {offlineQueueNotice}
            </p>
          )}
        </form>
      </div>
    </div>
  );
}
