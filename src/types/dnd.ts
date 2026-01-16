// src/types/dnd.ts

import type { ReactNode } from 'react';

/**
 * Types of draggable items in the application
 */
export type DragType = 'task' | 'subtask';

/**
 * Payload attached to draggable items.
 * Contains minimal information needed for drag operations.
 */
export interface DragPayload {
  /** Unique identifier of the draggable item */
  id: string;
  /** Type of the draggable item */
  type: DragType;
  /** Container ID for cross-container drops (e.g., view or parent task ID) */
  containerId?: string;
}

/**
 * Props for the DndProvider component
 */
export interface DndProviderProps {
  /** Child components to wrap with drag context */
  children: ReactNode;
  /** Callback fired when a drag operation starts */
  onDragStart?: (payload: DragPayload) => void;
  /** Callback fired when a drag operation ends */
  onDragEnd?: (payload: DragPayload, overId: string | null) => void;
  /** Callback fired when a drag operation is cancelled */
  onDragCancel?: () => void;
  /** Render function for the drag overlay content */
  renderOverlay?: (activePayload: DragPayload | null) => ReactNode;
}
