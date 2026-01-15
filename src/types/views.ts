// src/types/views.ts
import type { TaskStatus, TaskPriority } from './task';

/** Available view identifiers */
export type ViewId =
  | 'inbox'
  | 'today'
  | 'upcoming'
  | 'someday'
  | 'projects'
  | 'tags'
  | 'all'
  | 'completed'
  | 'search';

/** View metadata */
export interface ViewDefinition {
  readonly id: ViewId;
  readonly label: string;
  readonly icon: string;
  readonly shortcut?: string;
}

/** Sort direction */
export type SortDirection = 'asc' | 'desc';

/** Fields that can be sorted */
export type SortField = 'title' | 'dueDate' | 'priority' | 'createdAt' | 'updatedAt' | 'order';

/** Sort configuration */
export interface SortConfig {
  field: SortField;
  direction: SortDirection;
}

/** Date range filter */
export interface DateRangeFilter {
  start?: string;
  end?: string;
}

/** Filter criteria for tasks (arrays for multi-select) */
export interface TaskFilter {
  status?: readonly TaskStatus[];
  priority?: readonly TaskPriority[];
  tags?: readonly string[];
  project?: string | null;
  dueDate?: DateRangeFilter;
  completed?: boolean;
  hasRecurrence?: boolean;
  searchQuery?: string;
}

/** Combined filter and sort for a view */
export interface ViewConfig {
  filter: TaskFilter;
  sort: SortConfig;
  groupBy?: 'project' | 'priority' | 'dueDate' | 'tags' | 'status';
}

/** Grouping result type */
export interface TaskGroup<T extends string = string> {
  readonly key: T;
  readonly label: string;
  readonly taskIds: readonly string[];
}
