// src/config/viewConfig.ts
import type { ViewId } from '@/types/views';

/**
 * Sort mode determines how tasks are ordered in a view.
 * - 'manual': User can reorder tasks via drag and drop
 * - 'auto-date': Tasks are sorted by due date (ascending)
 * - 'auto-priority': Tasks are sorted by priority
 * - 'grouped': Tasks are grouped by a field (project, tags, etc.)
 */
export type SortMode = 'manual' | 'auto-date' | 'auto-priority' | 'grouped';

/**
 * Configuration for a specific view defining sort mode and reorder capability.
 */
export interface ViewSortConfig {
  /** How tasks are sorted in this view */
  sortMode: SortMode;
  /** Whether manual reordering via drag and drop is allowed */
  allowReorder: boolean;
}

/**
 * Configuration mapping for each view ID.
 * Views with 'manual' sortMode allow drag-and-drop reordering.
 * Views with 'auto-*' or 'grouped' sortMode disable manual reordering.
 */
export const VIEW_CONFIG: Record<ViewId, ViewSortConfig> = {
  inbox: { sortMode: 'manual', allowReorder: true },
  today: { sortMode: 'manual', allowReorder: true },
  upcoming: { sortMode: 'auto-date', allowReorder: false },
  someday: { sortMode: 'manual', allowReorder: true },
  projects: { sortMode: 'grouped', allowReorder: false },
  tags: { sortMode: 'grouped', allowReorder: false },
  all: { sortMode: 'manual', allowReorder: true },
  completed: { sortMode: 'auto-date', allowReorder: false },
  search: { sortMode: 'auto-priority', allowReorder: false },
};

/**
 * Helper to check if a view allows manual reordering.
 */
export function viewAllowsReorder(viewId: ViewId): boolean {
  return VIEW_CONFIG[viewId].allowReorder;
}

/**
 * Helper to get the sort mode for a view.
 */
export function getViewSortMode(viewId: ViewId): SortMode {
  return VIEW_CONFIG[viewId].sortMode;
}
