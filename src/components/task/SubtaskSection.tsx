// src/components/task/SubtaskSection.tsx
import { useState, useCallback, useRef, useMemo } from 'react';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { useDndMonitor, type DragEndEvent, type DragOverEvent } from '@dnd-kit/core';
import { cn } from '@/lib/cn';
import { useTaskStore } from '@/stores/taskStore';
import { DndProvider } from '@/components/dnd';
import { SortableSubtaskItem } from './SortableSubtaskItem';
import type { Subtask } from '@/types';
import type { DragPayload } from '@/types/dnd';

/**
 * Insertion indicator shown between subtasks during drag.
 */
function InsertionIndicator() {
  return (
    <div
      className="h-0.5 bg-accent rounded-full mx-2 transition-opacity duration-150"
      data-testid="subtask-insertion-indicator"
      aria-hidden="true"
    />
  );
}

export interface SubtaskSectionProps {
  /** ID of the parent task */
  taskId: string;
  /** Array of subtasks to display (in order) */
  subtasks: readonly Subtask[];
  /** Callback when a subtask's completion status is toggled */
  onSubtaskToggle: (subtaskId: string, completed: boolean) => void;
}

/**
 * SubtaskSectionInner handles the sortable logic inside the DndProvider.
 */
function SubtaskSectionInner({ taskId, subtasks, onSubtaskToggle }: SubtaskSectionProps) {
  const reorderSubtasks = useTaskStore((s) => s.reorderSubtasks);

  // Track drag state for insertion indicator
  const [dragOverInfo, setDragOverInfo] = useState<{
    overId: string | null;
    activeId: string | null;
  }>({ overId: null, activeId: null });

  // Snapshot of subtask order at drag start for cancel handling
  const dragStartOrderRef = useRef<string[] | null>(null);

  // Announcement for screen readers
  const [announcement, setAnnouncement] = useState('');

  const handleDragEndCallback = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;

      // Clear drag state
      setDragOverInfo({ overId: null, activeId: null });
      dragStartOrderRef.current = null;

      // Guard: no valid drop target
      if (!over) return;

      // Guard: dropped on same position
      if (active.id === over.id) return;

      const subtaskIds = subtasks.map((s) => s.id);
      const activeId = String(active.id);
      const overId = String(over.id);

      // Validate IDs still exist
      const fromIndex = subtaskIds.indexOf(activeId);
      const toIndex = subtaskIds.indexOf(overId);

      if (fromIndex === -1 || toIndex === -1) return;

      // Perform reorder via store action
      try {
        await reorderSubtasks(taskId, fromIndex, toIndex);
        // Announce for screen readers
        setAnnouncement(
          `Subtask moved to position ${String(toIndex + 1)} of ${String(subtasks.length)}`
        );
      } catch (error) {
        console.error('Failed to reorder subtasks:', error);
        setAnnouncement('Failed to reorder subtask');
      }
    },
    [subtasks, taskId, reorderSubtasks]
  );

  // Monitor drag events within the DndProvider
  useDndMonitor({
    onDragStart(event) {
      dragStartOrderRef.current = subtasks.map((s) => s.id);
      setDragOverInfo({ overId: null, activeId: String(event.active.id) });
    },
    onDragOver(event: DragOverEvent) {
      const overId = event.over?.id;
      setDragOverInfo((prev) => ({
        ...prev,
        overId: overId ? String(overId) : null,
      }));
    },
    onDragEnd(event: DragEndEvent) {
      void handleDragEndCallback(event);
    },
    onDragCancel() {
      setDragOverInfo({ overId: null, activeId: null });
      dragStartOrderRef.current = null;
      setAnnouncement('Reorder cancelled');
    },
  });

  // Keyboard reorder handler
  const handleKeyboardReorder = useCallback(
    (fromIndex: number, toIndex: number) => {
      void (async () => {
        try {
          await reorderSubtasks(taskId, fromIndex, toIndex);
          setAnnouncement(
            `Subtask moved to position ${String(toIndex + 1)} of ${String(subtasks.length)}`
          );
        } catch (error) {
          console.error('Failed to reorder subtasks:', error);
          setAnnouncement('Failed to reorder subtask');
        }
      })();
    },
    [taskId, subtasks.length, reorderSubtasks]
  );

  // Calculate insertion indicator position
  const { activeId, overId } = dragOverInfo;
  const insertionIndex = useMemo(() => {
    if (!activeId || !overId || activeId === overId) return null;
    return subtasks.findIndex((s) => s.id === overId);
  }, [activeId, overId, subtasks]);

  const subtaskIds = useMemo(() => subtasks.map((s) => s.id), [subtasks]);

  // Only enable sorting if more than 1 subtask
  const allowSort = subtasks.length > 1;

  return (
    <SortableContext items={subtaskIds} strategy={verticalListSortingStrategy}>
      <div role="list" aria-label="Subtasks" className="space-y-1" data-testid="subtask-list">
        {subtasks.map((subtask, index) => (
          <div key={subtask.id} role="listitem">
            {/* Insertion indicator before this item */}
            {insertionIndex === index && <InsertionIndicator />}

            <SortableSubtaskItem
              subtask={subtask}
              parentTaskId={taskId}
              index={index}
              total={subtasks.length}
              disabled={!allowSort}
              onToggle={onSubtaskToggle}
              {...(allowSort && { onKeyboardReorder: handleKeyboardReorder })}
            />
          </div>
        ))}
        {/* Insertion indicator at the end */}
        {insertionIndex === subtasks.length && <InsertionIndicator />}
      </div>

      {/* Screen reader announcements */}
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>
    </SortableContext>
  );
}

/**
 * Renders a drag preview for a subtask during drag operations.
 */
function SubtaskDragPreview({
  subtaskId,
  subtasks,
}: {
  subtaskId: string;
  subtasks: readonly Subtask[];
}) {
  const subtask = subtasks.find((s) => s.id === subtaskId);
  if (!subtask) return null;

  return (
    <div className="bg-surface-primary border border-border rounded-md shadow-lg px-3 py-2 min-w-[150px]">
      <span
        className={cn('text-sm truncate', subtask.completed && 'line-through text-content-muted')}
      >
        {subtask.title}
      </span>
    </div>
  );
}

/**
 * SubtaskSection displays a list of subtasks with drag-and-drop reordering.
 *
 * Features:
 * - Drag-and-drop reordering within the subtask list
 * - Keyboard reordering with Shift+Arrow keys on drag handle
 * - Visual feedback with insertion indicator during drag
 * - Persists order to IndexedDB atomically via store action
 * - Scoped DnD context to prevent interference with task list drag
 * - Accessibility announcements for reorder operations
 *
 * @example
 * ```tsx
 * <SubtaskSection
 *   taskId={task.id}
 *   subtasks={task.subtasks}
 *   onSubtaskToggle={handleToggle}
 * />
 * ```
 */
export function SubtaskSection({ taskId, subtasks, onSubtaskToggle }: SubtaskSectionProps) {
  // Render overlay with subtask preview during drag
  const renderOverlay = useCallback(
    (payload: DragPayload | null) => {
      if (!payload) return null;
      return <SubtaskDragPreview subtaskId={payload.id} subtasks={subtasks} />;
    },
    [subtasks]
  );

  // No subtasks - render nothing
  if (subtasks.length === 0) {
    return null;
  }

  // Wrap in scoped DndProvider for subtask-only drag context
  return (
    <DndProvider renderOverlay={renderOverlay}>
      <SubtaskSectionInner taskId={taskId} subtasks={subtasks} onSubtaskToggle={onSubtaskToggle} />
    </DndProvider>
  );
}

SubtaskSection.displayName = 'SubtaskSection';
