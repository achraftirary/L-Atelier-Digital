import { ProductionItem, ProductionStatus } from '../types';

interface ProductionCardProps {
  item: ProductionItem;
  onEdit: (item: ProductionItem) => void;
  isDragging?: boolean;
  isSelected?: boolean;
  onToggleSelect?: (id: string) => void;
  isSelectionMode?: boolean;
}

export default function ProductionCard({ item, onEdit, isDragging = false, isSelected = false, onToggleSelect, isSelectionMode = false }: ProductionCardProps) {
  const getStatusColor = (status: ProductionStatus) => {
    switch (status) {
      case ProductionStatus.ATTENTE_PLAN:
        return 'bg-white border-slate-300 hover:border-slate-400';
      case ProductionStatus.EN_COURS_FABRICATION:
        return 'bg-white border-blue-300 hover:border-blue-400';
      case ProductionStatus.TERMINE_USINE:
        return 'bg-white border-amber-300 hover:border-amber-400';
      case ProductionStatus.LIVRE:
        return 'bg-white border-emerald-300 hover:border-emerald-400';
      case ProductionStatus.EN_POSE:
        return 'bg-white border-indigo-300 hover:border-indigo-400';
      default:
        return 'bg-white border-slate-300 hover:border-slate-400';
    }
  };

  const getProgressColor = (percentage: number) => {
    if (percentage === 100) return 'bg-emerald-600';
    if (percentage >= 75) return 'bg-amber-600';
    if (percentage >= 50) return 'bg-blue-600';
    return 'bg-slate-400';
  };

  return (
    <div
      className={`p-4 mb-3 rounded-lg border transition-all cursor-move relative group ${
        isDragging 
          ? 'bg-white border-blue-400 shadow-xl' 
          : isSelected
          ? `${getStatusColor(item.status)} ring-2 ring-blue-500 shadow-md`
          : `${getStatusColor(item.status)} shadow-sm hover:shadow-md`
      }`}
      onClick={isSelectionMode ? () => onToggleSelect?.(item.id) : undefined}
    >
      {isSelectionMode && (
        <div className="absolute top-2 left-2 z-10">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={() => onToggleSelect?.(item.id)}
            onClick={(e) => e.stopPropagation()}
            className="w-4 h-4 rounded accent-blue-600 cursor-pointer"
          />
        </div>
      )}
      <div className={`flex justify-between items-start mb-3${isSelectionMode ? ' pl-6' : ''}`}>
        <h3 className="font-bold text-gray-900 text-sm pr-8 leading-tight">{item.designation}</h3>
        <div className="flex items-center gap-1">
          {item.reliquat > 0 && (
            <span className="animate-pulse bg-red-600 text-white text-xs px-2 py-0.5 rounded-full font-medium flex items-center gap-1">
              <svg className="w-3 h-3 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
              </svg>
              Reliquat: {item.reliquat}
            </span>
          )}
          {!isDragging && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onEdit(item);
              }}
              className="absolute top-3 right-3 p-1.5 bg-white rounded-md shadow-sm opacity-0 group-hover:opacity-100 transition-opacity border border-gray-200 hover:bg-gray-50 hover:border-gray-300"
              title="Modifier"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
          )}
        </div>
      </div>

      <div className="space-y-2 text-xs text-gray-700">
        <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
          <span className="font-medium flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" />
            </svg>
            Dimensions
          </span>
          <span className="font-semibold text-gray-900">{item.dimensions}</span>
        </div>
        
        <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
          <span className="font-medium flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 20l4-16m2 16l4-16M6 9h14M4 15h14" />
            </svg>
            Quantité
          </span>
          <span className="font-semibold text-gray-900">{item.quantity}</span>
        </div>
        
        <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
          <span className="font-medium flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
            </svg>
            Finition
          </span>
          <span className="uppercase font-semibold text-gray-900">{item.finishing}</span>
        </div>
      </div>

      {/* Barre de progression */}
      <div className="mt-3">
        <div className="flex justify-between items-center mb-1.5">
          <span className="text-xs font-medium text-gray-600 flex items-center gap-1.5">
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
            </svg>
            Avancement
          </span>
          <span className="text-xs font-semibold text-gray-900">{item.progressPercentage}%</span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
          <div
            className={`h-full ${getProgressColor(item.progressPercentage)} transition-all duration-300`}
            style={{ width: `${item.progressPercentage}%` }}
          >
          </div>
        </div>
      </div>
    </div>
  );
}
