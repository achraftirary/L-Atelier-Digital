import { Droppable, Draggable } from '@hello-pangea/dnd';
import { ProductionItem, ProductionStatus, StatusLabels } from '../types';
import ProductionCard from './ProductionCard';

interface KanbanColumnProps {
  status: ProductionStatus;
  items: ProductionItem[];
  onEditItem?: (item: ProductionItem) => void;
  selectedItemIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
  isSelectionMode?: boolean;
}

export default function KanbanColumn({ status, items, onEditItem, selectedItemIds, onToggleSelect, isSelectionMode }: KanbanColumnProps) {
  const getColumnColor = (status: ProductionStatus) => {
    switch (status) {
      case ProductionStatus.ATTENTE_PLAN:
        return 'border-slate-300 bg-slate-50';
      case ProductionStatus.EN_COURS_FABRICATION:
        return 'border-blue-300 bg-blue-50';
      case ProductionStatus.TERMINE_USINE:
        return 'border-amber-300 bg-amber-50';
      case ProductionStatus.LIVRE:
        return 'border-emerald-300 bg-emerald-50';
      case ProductionStatus.EN_POSE:
        return 'border-indigo-300 bg-indigo-50';
      default:
        return 'border-slate-300 bg-slate-50';
    }
  };

  const getHeaderColor = (status: ProductionStatus) => {
    switch (status) {
      case ProductionStatus.ATTENTE_PLAN:
        return 'bg-slate-700';
      case ProductionStatus.EN_COURS_FABRICATION:
        return 'bg-blue-700';
      case ProductionStatus.TERMINE_USINE:
        return 'bg-amber-400';
      case ProductionStatus.LIVRE:
        return 'bg-emerald-700';
      case ProductionStatus.EN_POSE:
        return 'bg-indigo-700';
      default:
        return 'bg-slate-700';
    }
  };

  const getHeaderTextColor = (status: ProductionStatus) => {
    return status === ProductionStatus.TERMINE_USINE ? 'text-amber-900' : 'text-white';
  };

  const getHeaderDotColor = (status: ProductionStatus) => {
    return status === ProductionStatus.TERMINE_USINE ? 'bg-amber-800' : 'bg-white';
  };

  return (
    <div className={`flex flex-col rounded-lg border ${getColumnColor(status)} min-h-[calc(100vh-200px)] w-80 shadow-md hover:shadow-lg transition-shadow duration-200`}>
      {/* En-tête de la colonne */}
      <div className={`${getHeaderColor(status)} ${getHeaderTextColor(status)} px-5 py-3.5 rounded-t-lg`}>
        <h2 className="font-semibold text-base flex items-center gap-2">
          <span className={`w-1.5 h-1.5 ${getHeaderDotColor(status)} rounded-full`}></span>
          {StatusLabels[status]}
        </h2>
        <p className="text-sm opacity-90 mt-1 font-medium">
          {items.length} élément{items.length !== 1 ? 's' : ''}
        </p>
      </div>

      {/* Zone de drop */}
      <Droppable 
        droppableId={status}
        renderClone={(provided, snapshot, rubric) => {
          const item = items[rubric.source.index];
          return (
            <div
              ref={provided.innerRef}
              {...provided.draggableProps}
              {...provided.dragHandleProps}
              style={provided.draggableProps.style}
            >
              <ProductionCard 
                item={item} 
                onEdit={onEditItem || (() => {})} 
                isDragging={snapshot.isDragging}
                isSelected={selectedItemIds?.has(item.id) ?? false}
                onToggleSelect={onToggleSelect}
                isSelectionMode={isSelectionMode ?? false}
              />
            </div>
          );
        }}
      >
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`flex-1 p-4 transition-colors duration-200 rounded-b-lg min-h-[calc(100vh-280px)] ${
              snapshot.isDraggingOver 
                ? 'bg-blue-50 border-2 border-blue-300 border-dashed' 
                : 'bg-transparent'
            }`}
          >
            {items.map((item, index) => (
              <Draggable key={item.id} draggableId={item.id} index={index}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    style={provided.draggableProps.style}
                  >
                    <ProductionCard 
                      item={item} 
                      onEdit={onEditItem || (() => {})} 
                      isDragging={snapshot.isDragging}
                      isSelected={selectedItemIds?.has(item.id) ?? false}
                      onToggleSelect={onToggleSelect}
                      isSelectionMode={isSelectionMode ?? false}
                    />
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
            
            {items.length === 0 && (
              <div className="flex items-center justify-center h-32 text-gray-400 text-sm">
                Aucun élément
              </div>
            )}
          </div>
        )}
      </Droppable>
    </div>
  );
}
