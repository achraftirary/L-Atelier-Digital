import { DragDropContext, DropResult } from '@hello-pangea/dnd';
import { ProductionItem, ProductionStatus } from '../types';
import KanbanColumn from './KanbanColumn';

interface KanbanBoardProps {
  filteredItems: ProductionItem[];
  onDragEnd: (result: DropResult) => void;
  onEditItem?: (item: ProductionItem) => void;
  selectedItemIds?: Set<string>;
  onToggleSelect?: (id: string) => void;
  isSelectionMode?: boolean;
}

export default function KanbanBoard({ filteredItems, onDragEnd, onEditItem, selectedItemIds, onToggleSelect, isSelectionMode }: KanbanBoardProps) {
  const statuses: ProductionStatus[] = [
    ProductionStatus.ATTENTE_PLAN,
    ProductionStatus.EN_COURS_FABRICATION,
    ProductionStatus.TERMINE_USINE,
    ProductionStatus.LIVRE,
    ProductionStatus.EN_POSE,
  ];

  // Grouper les items par statut
  const getItemsByStatus = (status: ProductionStatus) => {
    return filteredItems.filter((item) => item.status === status);
  };

  return (
    <DragDropContext onDragEnd={onDragEnd}>
      <div className="overflow-x-auto w-full">
        <div className="flex gap-4 p-4 min-w-max justify-center">
          {statuses.map((status) => (
            <KanbanColumn
              key={status}
              status={status}
              items={getItemsByStatus(status)}
              onEditItem={onEditItem}
              selectedItemIds={selectedItemIds}
              onToggleSelect={onToggleSelect}
              isSelectionMode={isSelectionMode}
            />
          ))}
        </div>
      </div>
    </DragDropContext>
  );
}
