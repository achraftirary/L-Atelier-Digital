import ImageUploadField from './ImageUploadField';

interface FinishChecklistProps {
  enabled: boolean;
  note: string;
  images: string[];
  isInternal: boolean;
  hasExistingProof: boolean;
  saving: boolean;
  onNoteChange: (value: string) => void;
  onImagesChange: (value: string[]) => void;
  onInternalChange: (value: boolean) => void;
}

export default function FinishChecklist({
  enabled,
  note,
  images,
  isInternal,
  hasExistingProof,
  saving,
  onNoteChange,
  onImagesChange,
  onInternalChange,
}: FinishChecklistProps) {
  if (!enabled) return null;

  return (
    <div className="col-span-2 border border-emerald-200 bg-emerald-50 rounded-xl p-4">
      <div className="flex items-center gap-2 mb-1">
        <h3 className="text-sm font-semibold text-emerald-800">Preuve de pose</h3>
        <span className="text-xs bg-emerald-100 text-emerald-600 px-2 py-0.5 rounded-full">Optionnelle</span>
      </div>
      <p className="text-xs text-emerald-700 mb-3">
        Ajoutez une photo et une observation pour la traçabilité SAV. Vous pouvez enregistrer sans si vous souhaitez le faire plus tard.
      </p>

      {hasExistingProof && (
        <div className="mb-3 px-3 py-2 rounded-lg bg-emerald-100 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <span className="text-emerald-600 font-bold">✓</span>
          Une preuve de pose existe déjà pour cette unité.
        </div>
      )}

      <textarea
        value={note}
        onChange={(e) => onNoteChange(e.target.value)}
        rows={2}
        placeholder="Ex: Pose validée, joints contrôlés, finition conforme."
        className="w-full px-3 py-2 mb-3 border border-emerald-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500 bg-white text-sm"
      />

      <label className="inline-flex items-center gap-2 text-xs text-gray-700 mb-3">
        <input
          type="checkbox"
          checked={isInternal}
          onChange={(e) => onInternalChange(e.target.checked)}
        />
        Observation interne (non visible dans les rapports client)
      </label>

      <ImageUploadField imageUrls={images} onChange={onImagesChange} />

      {saving && <p className="text-xs text-emerald-700 mt-3">Enregistrement de la preuve en cours…</p>}
    </div>
  );
}
