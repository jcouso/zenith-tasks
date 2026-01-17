// src/components/layout/DetailPanel.tsx

import { useCallback } from 'react';
import { cn } from '@/lib/cn';
import { TaskDetail } from '@/components/task/TaskDetail';
import { useTaskStore } from '@/stores/taskStore';
import { useUIStore } from '@/stores/uiStore';
import { useToast } from '@/hooks/useToast';
import type { TaskPriority } from '@/types/task';

export interface DetailPanelProps {
  /** The ID of the task to display */
  taskId: string;
  /** Additional CSS classes */
  className?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * DetailPanel is a slide-in panel that displays task details.
 *
 * Features:
 * - Displays when a task is selected
 * - Provides task editing capabilities (title, description, priority)
 * - Handles subtask toggling
 * - Shows error toasts on update failures
 * - Responsive width (400px on desktop, full on mobile)
 *
 * The panel slides in from the right and can be closed via:
 * - Close button in TaskDetail
 * - Escape key
 * - Clicking outside (handled by parent)
 */
export function DetailPanel({
  taskId,
  className,
  'data-testid': testId = 'detail-panel',
}: DetailPanelProps) {
  // Get task from store
  const task = useTaskStore((state) => state.tasks[taskId] ?? null);
  const updateTask = useTaskStore((state) => state.updateTask);

  // UI state
  const clearSelection = useUIStore((state) => state.clearSelection);

  // Toast for error display
  const toast = useToast();

  // Handle close - clear selection and close panel
  const handleClose = useCallback(() => {
    clearSelection();
  }, [clearSelection]);

  // Handle title update
  const handleUpdateTitle = useCallback(
    async (id: string, title: string) => {
      await updateTask(id, { title });
    },
    [updateTask]
  );

  // Handle priority update
  const handleUpdatePriority = useCallback(
    async (id: string, priority: TaskPriority) => {
      await updateTask(id, { priority });
    },
    [updateTask]
  );

  // Handle description update
  const handleUpdateDescription = useCallback(
    async (id: string, description: string) => {
      await updateTask(id, { description: description || null });
    },
    [updateTask]
  );

  // Handle subtask toggle
  const handleSubtaskToggle = useCallback(
    (taskIdParam: string, subtaskId: string, completed: boolean) => {
      const taskData = useTaskStore.getState().tasks[taskIdParam];
      if (!taskData) return;

      const updatedSubtasks = taskData.subtasks.map((st) =>
        st.id === subtaskId ? { ...st, completed } : st
      );

      void updateTask(taskIdParam, { subtasks: updatedSubtasks });
    },
    [updateTask]
  );

  // Handle error display
  const handleError = useCallback(
    (message: string) => {
      toast.error(message);
    },
    [toast]
  );

  return (
    <aside
      className={cn(
        // Layout
        'flex flex-col h-full',
        // Width - fixed on desktop, full on mobile
        'w-full sm:w-[400px] sm:min-w-[400px] sm:max-w-[400px]',
        // Border
        'border-l border-border',
        // Background
        'bg-surface-primary',
        // Animation
        'motion-safe:animate-in motion-safe:slide-in-from-right motion-safe:duration-200',
        className
      )}
      data-testid={testId}
      aria-label="Task details"
    >
      <TaskDetail
        task={task}
        onUpdateTitle={handleUpdateTitle}
        onUpdatePriority={handleUpdatePriority}
        onUpdateDescription={handleUpdateDescription}
        onSubtaskToggle={handleSubtaskToggle}
        onClose={handleClose}
        onError={handleError}
      />
    </aside>
  );
}

DetailPanel.displayName = 'DetailPanel';
