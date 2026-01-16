// src/types/dnd.ts

import type { ReactNode } from 'react';
import type { UniqueIdentifier } from '@dnd-kit/core';
import type { TaskStatus } from './task';

/**
 * Types of draggable items in the application
 */
export type DragType = 'task' | 'subtask';

/**
 * Types of droppable zones in the application
 */
export type DroppableType = 'taskList' | 'sidebarTarget';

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
 * Extended payload for task draggables with status information.
 * Used for cross-view drag operations.
 */
export interface TaskDraggableData {
  type: 'task';
  taskId: string;
  currentStatus: TaskStatus;
}

/**
 * Data attached to sidebar droppable zones.
 */
export interface SidebarDroppableData {
  type: 'sidebarTarget';
  targetStatus: TaskStatus;
}

/**
 * Sidebar droppable targets that tasks can be dropped onto.
 * Only status-based views that make sense for moving tasks.
 */
export const SIDEBAR_DROPPABLE_TARGETS: TaskStatus[] = ['inbox', 'today', 'upcoming', 'someday'];

/**
 * Type guard to check if a droppable is a sidebar target.
 */
export function isSidebarDroppable(
  id: UniqueIdentifier,
  data: unknown
): data is SidebarDroppableData {
  if (typeof id !== 'string' || !id.startsWith('sidebar:')) {
    return false;
  }
  if (data == null || typeof data !== 'object') {
    return false;
  }
  return (data as Record<string, unknown>).type === 'sidebarTarget';
}

/**
 * Type guard to check if draggable data is a task.
 */
export function isTaskDraggable(data: unknown): data is TaskDraggableData {
  if (data == null || typeof data !== 'object') {
    return false;
  }
  return (data as Record<string, unknown>).type === 'task';
}

/**
 * Extended payload for subtask draggables.
 * Used for subtask reordering within a task's detail panel.
 */
export interface SubtaskDraggableData {
  type: 'subtask';
  subtaskId: string;
  parentTaskId: string;
}

/**
 * Type guard to check if draggable data is a subtask.
 */
export function isSubtaskDraggable(data: unknown): data is SubtaskDraggableData {
  if (data == null || typeof data !== 'object') {
    return false;
  }
  return (data as Record<string, unknown>).type === 'subtask';
}

/**
 * Creates a namespaced sidebar droppable ID.
 */
export function createSidebarDroppableId(status: TaskStatus): string {
  return `sidebar:${status}`;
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
