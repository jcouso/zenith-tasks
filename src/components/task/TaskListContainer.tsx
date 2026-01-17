// src/components/task/TaskListContainer.tsx
import { useState, useCallback, useMemo, useRef, useLayoutEffect, useEffect } from 'react';
import { TaskList } from './TaskList';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useFilteredTaskList, useTaskShortcuts } from '@/hooks';
import { useViewStore } from '@/stores/viewStore';
import { useTaskStore } from '@/stores/taskStore';
import { useUIStore } from '@/stores/uiStore';
import type { ViewType } from '@/stores/types';
import type { EmptyStateVariant } from '@/components/ui';
import type { Task } from '@/types';

export interface TaskListContainerProps {
  /** Override the view to display (uses store's currentView if not provided) */
  view?: ViewType;
  /** Callback when a task row is clicked (e.g., to open detail panel) */
  onTaskClick?: (task: Task) => void;
  /** Callback for empty state action button */
  onEmptyAction?: () => void;
  /** Label for empty state action button */
  emptyActionLabel?: string;
  /** Whether keyboard navigation is enabled (default: true) */
  keyboardNavEnabled?: boolean;
  /** Additional CSS classes for the container */
  className?: string;
  /** Accessible label for the list */
  'aria-label'?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Maps ViewType to EmptyStateVariant.
 * Falls back to 'tasks' for unknown views.
 */
function getEmptyStateVariant(view: ViewType): EmptyStateVariant {
  const viewToVariant: Record<ViewType, EmptyStateVariant> = {
    inbox: 'inbox',
    today: 'today',
    upcoming: 'upcoming',
    someday: 'someday',
    completed: 'completed',
    all: 'all',
    projects: 'projects',
    tags: 'tags',
    search: 'all', // Search uses 'all' variant as fallback
  };
  return viewToVariant[view];
}

/**
 * Connected task list container that manages selection state and fetches tasks.
 *
 * This component:
 * - Uses useFilteredTaskList to get tasks based on current view/filters
 * - Owns selection state internally
 * - Reconciles selection when tasks change (clears if selected task is removed)
 * - Connects to task store for completing tasks
 *
 * @example
 * ```tsx
 * <TaskListContainer
 *   onTaskClick={handleOpenDetail}
 *   onEmptyAction={handleNewTask}
 * />
 * ```
 */
export function TaskListContainer({
  view: viewProp,
  onTaskClick,
  onEmptyAction,
  emptyActionLabel,
  keyboardNavEnabled = true,
  className,
  'aria-label': ariaLabel,
  'data-testid': testId = 'task-list-container',
}: TaskListContainerProps) {
  // Get current view from store, or use provided view
  const currentView = useViewStore((state) => state.currentView);
  const effectiveView = viewProp ?? currentView;

  // Get filtered tasks based on current view
  const tasks = useFilteredTaskList();

  // Selection state (owned by this container)
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  // Task IDs memoized for reconciliation check
  const taskIds = useMemo(() => new Set(tasks.map((t) => t.id)), [tasks]);

  // Track previous taskIds to detect changes
  const prevTaskIdsRef = useRef(taskIds);

  // Reconcile selection when tasks change
  // Only clear if selected task is no longer in the list
  // Using useLayoutEffect to run synchronously after DOM mutations but before paint
  // This is an intentional state reconciliation pattern - we need to clear selection
  // when the selected task is removed from the list
  useLayoutEffect(() => {
    const prevTaskIds = prevTaskIdsRef.current;
    prevTaskIdsRef.current = taskIds;

    // Only check if taskIds actually changed (not just reference)
    if (prevTaskIds !== taskIds && selectedTaskId && !taskIds.has(selectedTaskId)) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: reconciling selection state when selected task is removed
      setSelectedTaskId(null);
    }
  }, [selectedTaskId, taskIds]);

  // Get task actions from store
  const completeTask = useTaskStore((state) => state.completeTask);
  const uncompleteTask = useTaskStore((state) => state.uncompleteTask);
  const deleteTask = useTaskStore((state) => state.deleteTask);
  const getTask = useTaskStore((state) => state.getTask);

  // Get UI store for opening detail panel (edit)
  const openDetailPanel = useUIStore((state) => state.openDetailPanel);

  // Delete confirmation state
  const [pendingDeleteTaskId, setPendingDeleteTaskId] = useState<string | null>(null);
  const pendingDeleteTask = pendingDeleteTaskId ? getTask(pendingDeleteTaskId) : null;

  // Set data-modal-open attribute when delete confirmation is open
  useEffect(() => {
    if (pendingDeleteTaskId) {
      document.body.setAttribute('data-modal-open', 'true');
    } else {
      document.body.removeAttribute('data-modal-open');
    }
    return () => {
      document.body.removeAttribute('data-modal-open');
    };
  }, [pendingDeleteTaskId]);

  // Handle request to delete a task (shows confirmation)
  const handleRequestDelete = useCallback((taskId: string) => {
    setPendingDeleteTaskId(taskId);
  }, []);

  // Handle confirmed delete
  const handleConfirmDelete = useCallback(async () => {
    if (pendingDeleteTaskId) {
      await deleteTask(pendingDeleteTaskId);
      setPendingDeleteTaskId(null);
    }
  }, [pendingDeleteTaskId, deleteTask]);

  // Handle cancel delete
  const handleCancelDelete = useCallback(() => {
    setPendingDeleteTaskId(null);
  }, []);

  // Handle edit request (opens detail panel)
  const handleEdit = useCallback(
    (taskId: string) => {
      openDetailPanel(taskId);
    },
    [openDetailPanel]
  );

  // Register task action shortcuts
  useTaskShortcuts({
    selectedTaskId,
    onEdit: handleEdit,
    onRequestDelete: handleRequestDelete,
    enabled: keyboardNavEnabled,
  });

  // Handle task completion toggle
  const handleTaskComplete = useCallback(
    (taskId: string, completed: boolean) => {
      const toggleCompletion = async () => {
        try {
          if (completed) {
            await completeTask(taskId);
          } else {
            await uncompleteTask(taskId);
          }
        } catch (error) {
          // Error handling would go here (e.g., show toast)
          console.error('Failed to toggle task completion:', error);
        }
      };
      void toggleCompletion();
    },
    [completeTask, uncompleteTask]
  );

  // Get empty state variant based on view
  const emptyStateVariant = getEmptyStateVariant(effectiveView);

  // Compute aria-label if not provided
  const computedAriaLabel = ariaLabel ?? `${effectiveView} task list`;

  return (
    <>
      <TaskList
        tasks={tasks}
        selectedTaskId={selectedTaskId}
        onTaskSelect={setSelectedTaskId}
        {...(onTaskClick && { onTaskClick })}
        onTaskComplete={handleTaskComplete}
        emptyStateVariant={emptyStateVariant}
        {...(onEmptyAction && { onEmptyAction })}
        {...(emptyActionLabel && { emptyActionLabel })}
        keyboardNavEnabled={keyboardNavEnabled}
        {...(className && { className })}
        aria-label={computedAriaLabel}
        data-testid={testId}
      />
      <ConfirmDialog
        isOpen={pendingDeleteTaskId !== null}
        onClose={handleCancelDelete}
        onConfirm={handleConfirmDelete}
        title="Delete Task"
        message={
          pendingDeleteTask
            ? `Are you sure you want to delete "${pendingDeleteTask.title}"? This action cannot be undone.`
            : 'Are you sure you want to delete this task? This action cannot be undone.'
        }
        confirmLabel="Delete"
        cancelLabel="Cancel"
        variant="danger"
      />
    </>
  );
}

TaskListContainer.displayName = 'TaskListContainer';
