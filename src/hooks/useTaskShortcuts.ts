// src/hooks/useTaskShortcuts.ts

import { useEffect, useRef, useCallback } from 'react';
import { useKeyboardManager } from '@/contexts/KeyboardManager';
import { useTaskStore } from '@/stores/taskStore';
import { useUIStore } from '@/stores/uiStore';
import { Keys } from '@/types/keyboard';
import type { TaskPriority } from '@/types';

/**
 * Options for the task shortcuts hook.
 */
export interface UseTaskShortcutsOptions {
  /** Currently selected task ID (null if no selection) */
  selectedTaskId: string | null;
  /** Callback when edit is requested for a task */
  onEdit?: (taskId: string) => void;
  /** Callback when delete confirmation is requested for a task */
  onRequestDelete?: (taskId: string) => void;
  /** Whether shortcuts are enabled (default: true) */
  enabled?: boolean;
}

/**
 * Hook for registering task action keyboard shortcuts.
 *
 * Registers shortcuts for:
 * - d: Toggle done on selected task
 * - 1-4: Set priority P1-P4
 * - t: Move to Today
 * - s: Move to Someday
 * - i: Move to Inbox
 * - Delete/Backspace: Request delete confirmation
 * - e: Edit selected task
 *
 * The shortcuts are automatically unregistered when the component unmounts.
 * They are suppressed when modals or palettes are active, or when no task is selected.
 *
 * @example
 * ```tsx
 * function TaskListContainer() {
 *   const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);
 *
 *   useTaskShortcuts({
 *     selectedTaskId,
 *     onEdit: (id) => openEditModal(id),
 *     onRequestDelete: (id) => setDeleteTaskId(id),
 *   });
 *
 *   return <TaskList ... />;
 * }
 * ```
 */
export function useTaskShortcuts({
  selectedTaskId,
  onEdit,
  onRequestDelete,
  enabled = true,
}: UseTaskShortcutsOptions): void {
  const { register } = useKeyboardManager();

  // Get UI state for checking if shortcuts should be suppressed
  const activeOverlay = useUIStore((state) => state.activeOverlay);

  // Use refs to always have current values in handlers without re-registering shortcuts
  const selectedTaskIdRef = useRef(selectedTaskId);
  const onEditRef = useRef(onEdit);
  const onRequestDeleteRef = useRef(onRequestDelete);

  useEffect(() => {
    selectedTaskIdRef.current = selectedTaskId;
  }, [selectedTaskId]);

  useEffect(() => {
    onEditRef.current = onEdit;
  }, [onEdit]);

  useEffect(() => {
    onRequestDeleteRef.current = onRequestDelete;
  }, [onRequestDelete]);

  // Dynamic check for shortcut availability - requires selection and no blocking overlay
  const isAvailable = useCallback(() => {
    return (
      selectedTaskIdRef.current !== null && activeOverlay !== 'modal' && activeOverlay !== 'palette'
    );
  }, [activeOverlay]);

  useEffect(() => {
    if (!enabled) return;

    const unregisters: (() => void)[] = [];

    // d - Toggle done
    unregisters.push(
      register({
        id: 'task-toggle-done',
        key: Keys.D,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;

          const task = useTaskStore.getState().getTask(taskId);
          if (!task) return;

          if (task.status === 'done') {
            void useTaskStore.getState().uncompleteTask(taskId);
          } else {
            void useTaskStore.getState().completeTask(taskId);
          }
        },
        description: 'Toggle task completion',
      })
    );

    // 1 - Set priority P1
    unregisters.push(
      register({
        id: 'task-priority-1',
        key: Keys.ONE,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          void useTaskStore.getState().setPriority(taskId, 'p1' as TaskPriority);
        },
        description: 'Set priority to P1 (urgent)',
      })
    );

    // 2 - Set priority P2
    unregisters.push(
      register({
        id: 'task-priority-2',
        key: Keys.TWO,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          void useTaskStore.getState().setPriority(taskId, 'p2' as TaskPriority);
        },
        description: 'Set priority to P2 (high)',
      })
    );

    // 3 - Set priority P3
    unregisters.push(
      register({
        id: 'task-priority-3',
        key: Keys.THREE,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          void useTaskStore.getState().setPriority(taskId, 'p3' as TaskPriority);
        },
        description: 'Set priority to P3 (medium)',
      })
    );

    // 4 - Set priority P4
    unregisters.push(
      register({
        id: 'task-priority-4',
        key: Keys.FOUR,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          void useTaskStore.getState().setPriority(taskId, 'p4' as TaskPriority);
        },
        description: 'Set priority to P4 (low)',
      })
    );

    // t - Move to Today
    unregisters.push(
      register({
        id: 'task-move-today',
        key: Keys.T,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          void useTaskStore.getState().moveTaskToStatus(taskId, 'today');
        },
        description: 'Move task to Today',
      })
    );

    // s - Move to Someday
    unregisters.push(
      register({
        id: 'task-move-someday',
        key: Keys.S,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          void useTaskStore.getState().moveTaskToStatus(taskId, 'someday');
        },
        description: 'Move task to Someday',
      })
    );

    // i - Move to Inbox
    unregisters.push(
      register({
        id: 'task-move-inbox',
        key: Keys.I,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          void useTaskStore.getState().moveTaskToStatus(taskId, 'inbox');
        },
        description: 'Move task to Inbox',
      })
    );

    // Delete - Request delete confirmation
    unregisters.push(
      register({
        id: 'task-delete',
        key: Keys.DELETE,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          // Capture task ID at keypress time
          onRequestDeleteRef.current?.(taskId);
        },
        description: 'Delete task',
      })
    );

    // Backspace - Request delete confirmation (alternative key)
    unregisters.push(
      register({
        id: 'task-delete-backspace',
        key: Keys.BACKSPACE,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          // Capture task ID at keypress time
          onRequestDeleteRef.current?.(taskId);
        },
        description: 'Delete task',
      })
    );

    // e - Edit task
    unregisters.push(
      register({
        id: 'task-edit',
        key: Keys.E,
        scope: 'list',
        enabled: isAvailable,
        handler: () => {
          const taskId = selectedTaskIdRef.current;
          if (!taskId) return;
          onEditRef.current?.(taskId);
        },
        description: 'Edit task',
      })
    );

    // Cleanup all shortcuts on unmount
    return () => {
      unregisters.forEach((unregister) => unregister());
    };
  }, [enabled, register, isAvailable]);
}
