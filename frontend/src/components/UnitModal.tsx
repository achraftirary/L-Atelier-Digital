import { useState, useEffect } from 'react';
import { Unit } from '../types';

interface UnitModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: { unitIdentifier: string; internalObservation?: string }) => void;
  onDelete?: () => void;
  unit?: Unit | null;
}

export default function UnitModal({ isOpen, onClose, onSave, onDelete, unit }: UnitModalProps) {
  const [unitIdentifier, setUnitIdentifier] = useState('');
  const [internalObservation, setInternalObservation] = useState('');

  useEffect(() => {
    if (unit) {
      setUnitIdentifier(unit.unitIdentifier);
      setInternalObservation(unit.internalObservation || '');
    } else {
      setUnitIdentifier('');
      setInternalObservation('');
    }
  }, [unit, isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (unitIdentifier.trim()) {
      onSave({
        unitIdentifier: unitIdentifier.trim(),
        internalObservation: internalObservation.trim() || undefined,
      });
      setUnitIdentifier('');
      setInternalObservation('');
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900">
            {unit ? 'Modifier l\'unité' : 'Nouvelle unité'}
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
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Identifiant de l'unité *
            </label>
            <input
              type="text"
              value={unitIdentifier}
              onChange={(e) => setUnitIdentifier(e.target.value)}
              placeholder="Ex: VILLA 9, APPARTEMENT A1"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              autoFocus
            />
            <p className="text-xs text-gray-500 mt-1">
              Ce nom apparaîtra dans les rapports PDF
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Observation interne
              <span className="text-red-600 text-xs ml-2">(Confidentiel)</span>
            </label>
            <textarea
              value={internalObservation}
              onChange={(e) => setInternalObservation(e.target.value)}
              placeholder="Notes internes confidentielles (non visibles dans les PDFs clients)..."
              rows={3}
              className="w-full px-4 py-2 border border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 bg-red-50"
            />
            <p className="text-xs text-red-600 mt-1">
              ⚠️ Cette observation ne sera JAMAIS visible dans les rapports clients
            </p>
          </div>

          <div className="flex gap-3 pt-4 border-t border-gray-200">
            {unit && onDelete && (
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
              {unit ? 'Enregistrer' : 'Créer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
