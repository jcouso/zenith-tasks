// src/stores/types.ts
import type { Task, TaskStatus, TaskPriority, Subtask, Note, RecurrenceRule } from '@/types';

// Re-export for convenience
export type { Task, TaskStatus, TaskPriority, Subtask, Note, RecurrenceRule };

// ============================================================================
// View Types
// ============================================================================

/**
 * Available view types for the application.
 * Note: 'search' is NOT a view type - search is a filter that operates on any view.
 */
export type ViewType =
  | 'inbox'
  | 'today'
  | 'upcoming'
  | 'someday'
  | 'projects'
  | 'tags'
  | 'all'
  | 'completed';

/**
 * Branded type for ISO date strings (YYYY-MM-DD format).
 * Used as keys in grouped selectors for type safety and consistency.
 */
export type DateString = string & { readonly __brand: 'DateString' };

/**
 * Date range for filtering tasks (e.g., upcoming view customization).
 */
export interface DateRange {
  start: Date;
  end: Date;
}

/**
 * Project filter type for Projects View.
 * Uses discriminated union for explicit filter states:
 * - 'all': Show all projects
 * - 'project': Filter to a specific project by normalized key
 * - 'unassigned': Filter to tasks without a project
 */
export type ProjectsViewFilter =
  | { type: 'all' }
  | { type: 'project'; key: string }
  | { type: 'unassigned' };

/**
 * Tags View filter type.
 * Uses discriminated union for explicit filter states:
 * - 'all': Show all tags (grouped view)
 * - 'selected': Filter by selected tags (intersection/AND logic)
 * - 'tag': Filter to a specific tag
 * - 'untagged': Filter to tasks without tags
 */
export type TagsViewFilter =
  | { type: 'all' }
  | { type: 'selected'; tags: string[] }
  | { type: 'tag'; key: string }
  | { type: 'untagged' };

/**
 * View store state shape.
 */
export interface ViewState {
  /** Currently active view */
  currentView: ViewType;
  /** Search query filter (operates on top of any view) */
  searchQuery: string;
  /** Selected tags filter (AND logic - task must have ALL selected tags) */
  selectedTags: string[];
  /** Selected project filter (null means no filter) */
  selectedProject: string | null;
  /** Custom date range for upcoming view (null uses default 7 days) */
  dateRange: DateRange | null;
  /** Filter for Projects View (defaults to showing all projects) */
  projectsViewFilter: ProjectsViewFilter;
  /** Filter for Tags View (defaults to showing all tags grouped) */
  tagsViewFilter: TagsViewFilter;
}

/**
 * View store actions.
 */
export interface ViewActions {
  /** Switch to a different view */
  setView: (view: ViewType) => void;
  /** Update search query (debounced internally) */
  setSearchQuery: (query: string) => void;
  /** Add a tag to the filter (no duplicates) */
  addTagFilter: (tag: string) => void;
  /** Remove a tag from the filter */
  removeTagFilter: (tag: string) => void;
  /** Clear all tag filters */
  clearTagFilters: () => void;
  /** Set or clear project filter */
  setProjectFilter: (project: string | null) => void;
  /** Set custom date range for upcoming view */
  setDateRange: (range: DateRange | null) => void;
  /** Set filter for Projects View */
  setProjectsViewFilter: (filter: ProjectsViewFilter) => void;
  /** Clear Projects View filter (reset to 'all') */
  clearProjectsViewFilter: () => void;
  /** Set filter for Tags View */
  setTagsViewFilter: (filter: TagsViewFilter) => void;
  /** Toggle a tag in the Tags View selected filter (add if not present, remove if present) */
  toggleTagInFilter: (canonicalTag: string) => void;
  /** Clear Tags View filter (reset to 'all') */
  clearTagsViewFilter: () => void;
  /** Clear all filters but preserve current view */
  clearAllFilters: () => void;
  /** Reset to default state (inbox view, no filters) */
  resetView: () => void;
}

/**
 * View store actions including immediate search update.
 */
export interface ViewActionsExtended extends ViewActions {
  /** Update search query immediately without debounce (for testing/programmatic use) */
  setSearchQueryImmediate: (query: string) => void;
}

/**
 * Complete view store type combining state and actions.
 */
export type ViewStore = ViewState & ViewActionsExtended;

/**
 * Result type for grouped view selectors.
 * Generic K allows for typed keys (e.g., DateString for upcoming view).
 */
export interface GroupedTasks<K extends string = string> {
  /** Map of group key to tasks in that group */
  groups: Record<K, Task[]>;
  /** Ordered array of group keys for deterministic iteration */
  groupOrder: K[];
}

/**
 * View counts for sidebar badges.
 * Provides count of tasks in each view type.
 */
export type ViewCounts = Record<ViewType, number>;

/**
 * Input type for creating tasks via the store.
 * Minimal required fields with sensible defaults applied by the store.
 */
export interface StoreCreateTaskInput {
  title: string;
  description?: string | null;
  status?: TaskStatus;
  priority?: TaskPriority;
  dueDate?: string | null;
  dueTime?: string | null;
  tags?: string[];
  project?: string | null;
  recurrence?: RecurrenceRule | null;
}

/**
 * Fields that can be updated on a task.
 * Excludes immutable fields: id, createdAt, completedAt (managed by actions).
 */
export type TaskUpdates = Partial<Omit<Task, 'id' | 'createdAt' | 'completedAt'>>;

/**
 * Store state shape.
 */
export interface TaskState {
  /** Map of task id to task for O(1) lookups */
  tasks: Record<string, Task>;
  /** Ordered array of task ids */
  taskIds: string[];
  /** True while loading tasks from IndexedDB */
  isLoading: boolean;
  /** True once hydration has completed (success or failure) */
  isHydrated: boolean;
  /** Error from hydration, if any */
  hydrateError: Error | null;
}

/**
 * Store actions for task management.
 */
export interface TaskActions {
  /** Load tasks from IndexedDB into the store */
  hydrate: () => Promise<void>;
  /** Create a new task with defaults applied */
  createTask: (input: StoreCreateTaskInput) => Promise<Task>;
  /** Update an existing task's fields */
  updateTask: (id: string, updates: TaskUpdates) => Promise<Task>;
  /** Delete a task by id */
  deleteTask: (id: string) => Promise<void>;
  /** Mark a task as completed (stores statusBeforeDone) */
  completeTask: (id: string) => Promise<Task>;
  /** Revert a completed task to its previous status (or inbox if not stored) */
  uncompleteTask: (id: string, targetStatus?: TaskStatus) => Promise<Task>;
  /** Set task priority */
  setPriority: (id: string, priority: TaskPriority) => Promise<Task>;
  /** Synchronous getter for a task by id */
  getTask: (id: string) => Task | undefined;
  /**
   * Deletes multiple tasks. Non-existent IDs are silently skipped.
   */
  bulkDelete: (ids: string[]) => Promise<void>;
  /**
   * Applies updates to multiple tasks. Non-existent IDs are skipped.
   * Returns array of successfully updated tasks.
   */
  bulkUpdate: (ids: string[], updates: TaskUpdates) => Promise<Task[]>;
  /**
   * Moves a task to a specific index. Clamps index to valid range.
   * Does nothing if task doesn't exist or is already at target position.
   */
  moveTask: (id: string, toIndex: number) => Promise<void>;
  /**
   * Reorders tasks according to provided ID array.
   * Duplicates are deduplicated (first occurrence kept).
   * IDs not in the array retain their relative positions after provided IDs.
   */
  reorderTasks: (orderedIds: string[]) => Promise<void>;
  /**
   * Reorders tasks within a specific view.
   * Safely handles filtered views by only reordering visible tasks
   * and preserving non-visible task positions.
   * @param viewId - The view identifier (for future cross-view support)
   * @param orderedVisibleIds - The new order of visible task IDs
   */
  reorderTasksInView: (viewId: string, orderedVisibleIds: string[]) => Promise<void>;
  /**
   * Moves a task to a different status (cross-view drag).
   * No-op if task is already at target status, or if task is done/archived.
   * For 'upcoming' target, sets dueDate to tomorrow if none exists.
   * @param taskId - The task ID to move
   * @param targetStatus - The target status to move to
   */
  moveTaskToStatus: (taskId: string, targetStatus: TaskStatus) => Promise<void>;
  /**
   * Reorders subtasks within a task.
   * Moves subtask from fromIndex to toIndex and normalizes order values.
   * No-op if task doesn't exist or indices are invalid.
   * @param taskId - The parent task ID
   * @param fromIndex - Current index of the subtask to move
   * @param toIndex - Target index to move the subtask to
   */
  reorderSubtasks: (taskId: string, fromIndex: number, toIndex: number) => Promise<void>;
  /**
   * Renames a tag across all tasks that have it.
   * Case-insensitive matching for the old name.
   * Handles merge when renaming to an existing tag (deduplicates).
   * @param oldName - The current tag name to rename
   * @param newName - The new tag name
   * @returns Object with count of affected tasks
   */
  renameTag: (oldName: string, newName: string) => Promise<{ affected: number }>;
  /**
   * Deletes a tag from all tasks that have it.
   * Case-insensitive matching.
   * @param tagName - The tag name to delete
   * @returns Object with count of affected tasks
   */
  deleteTag: (tagName: string) => Promise<{ affected: number }>;
}

/**
 * Complete task store type combining state and actions.
 */
export type TaskStore = TaskState & TaskActions;
