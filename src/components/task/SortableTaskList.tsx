// src/components/task/SortableTaskList.tsx
import { useCallback, useState, useRef } from 'react';
import { SortableContext, verticalListSortingStrategy, arrayMove } from '@dnd-kit/sortable';
import { useDndMonitor, type DragEndEvent, type DragOverEvent } from '@dnd-kit/core';
import { cn } from '@/lib/cn';
import { useTaskStore } from '@/stores/taskStore';
import { useToast } from '@/hooks/useToast';
import { DndProvider } from '@/components/dnd';
import { isSidebarDroppable } from '@/types/dnd';
import { TaskItem } from './TaskItem';
import { SortableTaskItem } from './SortableTaskItem';
import type { Task } from '@/types';
import type { DragPayload } from '@/types/dnd';
import type { ViewId } from '@/types/views';

export interface SortableTaskListProps {
  /** Array of tasks to display (in order) */
  tasks: Task[];
  /** Current view ID for reorder context */
  viewId: ViewId;
  /** Whether manual reordering is allowed */
  allowReorder: boolean;
  /** Currently selected task ID */
  selectedTaskId: string | null;
  /** Callback when a task row is clicked */
  onTaskClick?: (task: Task) => void;
  /** Callback when a task's completion status is toggled */
  onTaskToggle?: (taskId: string, completed: boolean) => void;
  /** Callback when selection changes (for keyboard navigation) */
  onTaskSelect?: (taskId: string | null) => void;
  /** Callback when the item receives focus */
  onTaskFocus?: (taskId: string) => void;
  /** Additional CSS classes */
  className?: string;
  /** Accessible label for the list */
  'aria-label'?: string;
  /** Test ID for testing */
  'data-testid'?: string;
  /**
   * Whether to use an external DndContext (e.g., CrossViewDndProvider).
   * When true, does not create internal DndProvider.
   * @default false
   */
  useExternalDndContext?: boolean;
}

/**
 * Insertion indicator shown between tasks during drag.
 */
function InsertionIndicator() {
  return (
    <div
      className="h-0.5 bg-accent rounded-full mx-2 transition-opacity duration-150"
      data-testid="insertion-indicator"
      aria-hidden="true"
    />
  );
}

/**
 * Simplified task content for use inside SortableTaskItem.
 * Does not include listbox option role or keyboard handling - those are in SortableTaskItem.
 */
function TaskItemContent({
  task,
  isSelected,
  onToggleComplete,
}: {
  task: Task;
  isSelected: boolean;
  onToggleComplete: (taskId: string, completed: boolean) => void;
}) {
  const isCompleted = !!task.completedAt;

  const handleCheckboxClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
  }, []);

  const handleCheckedChange = useCallback(
    (checked: boolean) => {
      onToggleComplete(task.id, checked);
    },
    [task.id, onToggleComplete]
  );

  return (
    <div
      data-completed={isCompleted || undefined}
      className={cn(
        'flex items-center gap-3 px-3 py-2 rounded-md cursor-pointer flex-1',
        'transition-colors duration-150',
        'hover:bg-surface-secondary',
        isSelected && 'bg-surface-secondary'
      )}
    >
      {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-static-element-interactions */}
      <div onClick={handleCheckboxClick} className="shrink-0">
        <input
          type="checkbox"
          checked={isCompleted}
          onChange={(e) => handleCheckedChange(e.target.checked)}
          aria-label={`Mark "${task.title}" as ${isCompleted ? 'incomplete' : 'complete'}`}
          className="h-4 w-4 rounded border-gray-300"
        />
      </div>

      <span
        className={cn('flex-1 truncate text-sm', isCompleted && 'line-through text-content-muted')}
        title={task.title}
      >
        {task.title}
      </span>
    </div>
  );
}

/**
 * Static task list without drag-and-drop support.
 * Used when allowReorder is false.
 */
function StaticTaskList({
  tasks,
  selectedTaskId,
  onTaskClick,
  onTaskToggle,
  onTaskSelect,
  onTaskFocus,
  className,
  ariaLabel = 'Task list',
  testId = 'sortable-task-list',
}: {
  tasks: Task[];
  selectedTaskId: string | null;
  onTaskClick?: ((task: Task) => void) | undefined;
  onTaskToggle?: ((taskId: string, completed: boolean) => void) | undefined;
  onTaskSelect?: ((taskId: string | null) => void) | undefined;
  onTaskFocus?: ((taskId: string) => void) | undefined;
  className?: string | undefined;
  ariaLabel?: string | undefined;
  testId?: string | undefined;
}) {
  const handleTaskToggle = useCallback(
    (taskId: string, completed: boolean) => {
      onTaskToggle?.(taskId, completed);
    },
    [onTaskToggle]
  );

  const handleTaskClick = useCallback(
    (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (task) {
        onTaskSelect?.(taskId);
        onTaskClick?.(task);
      }
    },
    [tasks, onTaskClick, onTaskSelect]
  );

  const handleTaskFocus = useCallback(
    (taskId: string) => {
      onTaskFocus?.(taskId);
    },
    [onTaskFocus]
  );

  return (
    <div
      role="listbox"
      aria-label={ariaLabel}
      className={cn('space-y-1', className)}
      data-testid={testId}
    >
      {tasks.map((task) => (
        <TaskItem
          key={task.id}
          task={task}
          isSelected={selectedTaskId === task.id}
          tabIndex={selectedTaskId === task.id ? 0 : -1}
          id={`task-${task.id}`}
          onToggleComplete={handleTaskToggle}
          onClick={handleTaskClick}
          onFocus={() => handleTaskFocus(task.id)}
        />
      ))}
    </div>
  );
}

/**
 * Inner component that uses dnd-kit hooks (must be inside DndProvider).
 */
function SortableTaskListInner({
  tasks,
  viewId,
  selectedTaskId,
  onTaskClick,
  onTaskToggle,
  onTaskSelect,
  onTaskFocus,
  className,
  'aria-label': ariaLabel = 'Task list',
  'data-testid': testId = 'sortable-task-list',
}: Omit<SortableTaskListProps, 'allowReorder'>) {
  const reorderTasksInView = useTaskStore((s) => s.reorderTasksInView);
  const toast = useToast();

  // Track drag state for insertion indicator
  const [dragOverInfo, setDragOverInfo] = useState<{
    overId: string | null;
    activeId: string | null;
  }>({ overId: null, activeId: null });

  // Snapshot of task IDs at drag start to handle list mutations
  const dragStartSnapshotRef = useRef<string[] | null>(null);

  const handleDragEndCallback = useCallback(
    async (event: DragEndEvent) => {
      const { active, over } = event;

      // Guard: no valid drop target (dropped outside list or escaped)
      if (!over) {
        return;
      }

      // Skip if dropped on a sidebar target (cross-view drag handles this)
      if (isSidebarDroppable(over.id, over.data.current)) {
        return;
      }

      // Guard: dropped on same position
      if (active.id === over.id) {
        return;
      }

      const currentIds = tasks.map((t) => t.id);
      const activeId = String(active.id);
      const overId = String(over.id);

      // Validate IDs still exist (list may have mutated during drag)
      if (!currentIds.includes(activeId) || !currentIds.includes(overId)) {
        toast.warning('List changed during drag, operation cancelled');
        return;
      }

      const oldIndex = currentIds.indexOf(activeId);
      const newIndex = currentIds.indexOf(overId);
      const newOrder = arrayMove(currentIds, oldIndex, newIndex);

      try {
        await reorderTasksInView(viewId, newOrder);
      } catch (error) {
        toast.error('Failed to save order. Please try again.');
        console.error('Reorder failed:', error);
      }
    },
    [tasks, viewId, reorderTasksInView, toast]
  );

  // Monitor drag events within the DndProvider
  useDndMonitor({
    onDragStart(event) {
      dragStartSnapshotRef.current = tasks.map((t) => t.id);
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
      setDragOverInfo({ overId: null, activeId: null });
      dragStartSnapshotRef.current = null;
    },
    onDragCancel() {
      setDragOverInfo({ overId: null, activeId: null });
      dragStartSnapshotRef.current = null;
    },
  });

  const handleTaskToggle = useCallback(
    (taskId: string, completed: boolean) => {
      onTaskToggle?.(taskId, completed);
    },
    [onTaskToggle]
  );

  const handleTaskClick = useCallback(
    (taskId: string) => {
      const task = tasks.find((t) => t.id === taskId);
      if (task) {
        onTaskSelect?.(taskId);
        onTaskClick?.(task);
      }
    },
    [tasks, onTaskClick, onTaskSelect]
  );

  const handleTaskFocus = useCallback(
    (taskId: string) => {
      onTaskFocus?.(taskId);
    },
    [onTaskFocus]
  );

  // Calculate insertion indicator position
  const { activeId, overId } = dragOverInfo;
  const insertionIndex =
    activeId && overId && activeId !== overId ? tasks.findIndex((t) => t.id === overId) : null;

  const taskIds = tasks.map((t) => t.id);

  return (
    <SortableContext items={taskIds} strategy={verticalListSortingStrategy}>
      <div
        role="listbox"
        aria-label={ariaLabel}
        className={cn('space-y-1', className)}
        data-testid={testId}
      >
        {tasks.map((task, index) => (
          <div key={task.id}>
            {/* Insertion indicator before this item */}
            {insertionIndex === index && <InsertionIndicator />}

            <SortableTaskItem
              task={task}
              isSelected={selectedTaskId === task.id}
              tabIndex={selectedTaskId === task.id ? 0 : -1}
              id={`task-${task.id}`}
              onClick={handleTaskClick}
              onFocus={() => handleTaskFocus(task.id)}
            >
              {/* Inner TaskItem content rendered without listbox option role */}
              <TaskItemContent
                task={task}
                isSelected={selectedTaskId === task.id}
                onToggleComplete={handleTaskToggle}
              />
            </SortableTaskItem>
          </div>
        ))}
        {/* Insertion indicator at the end */}
        {insertionIndex === tasks.length && <InsertionIndicator />}
      </div>
    </SortableContext>
  );
}

/**
 * Renders a drag preview for a task during drag operations.
 */
function TaskDragPreview({ taskId, tasks }: { taskId: string; tasks: Task[] }) {
  const task = tasks.find((t) => t.id === taskId);
  if (!task) return null;

  return (
    <div className="bg-surface-primary border border-border rounded-md shadow-lg px-3 py-2 min-w-[200px]">
      <span className="text-sm truncate">{task.title}</span>
    </div>
  );
}

/**
 * SortableTaskList displays a list of tasks that can be reordered via drag and drop.
 *
 * Features:
 * - Drag-and-drop reordering within the same view
 * - Cross-view drag support when used with CrossViewDndProvider
 * - Visual feedback with insertion indicator during drag
 * - Persists order to IndexedDB atomically
 * - Handles list mutations during drag gracefully
 * - Falls back to static list when reorder is disabled
 *
 * @example
 * ```tsx
 * // Standalone usage (creates its own DndContext)
 * <SortableTaskList
 *   tasks={tasks}
 *   viewId="inbox"
 *   allowReorder={true}
 *   selectedTaskId={selectedId}
 *   onTaskClick={handleTaskClick}
 *   onTaskToggle={handleToggle}
 * />
 *
 * // With CrossViewDndProvider (for cross-view drag)
 * <CrossViewDndProvider>
 *   <Sidebar />
 *   <SortableTaskList
 *     tasks={tasks}
 *     viewId="inbox"
 *     allowReorder={true}
 *     useExternalDndContext={true}
 *     ...
 *   />
 * </CrossViewDndProvider>
 * ```
 */
export function SortableTaskList(props: SortableTaskListProps) {
  const {
    tasks,
    allowReorder,
    selectedTaskId,
    onTaskClick,
    onTaskToggle,
    onTaskSelect,
    onTaskFocus,
    className,
    'aria-label': ariaLabel = 'Task list',
    'data-testid': testId = 'sortable-task-list',
    useExternalDndContext = false,
  } = props;

  // Render overlay with task preview during drag
  const renderOverlay = useCallback(
    (payload: DragPayload | null) => {
      if (!payload) return null;
      return <TaskDragPreview taskId={payload.id} tasks={tasks} />;
    },
    [tasks]
  );

  // If reorder is not allowed, render static list without DnD
  if (!allowReorder) {
    return (
      <StaticTaskList
        tasks={tasks}
        selectedTaskId={selectedTaskId}
        onTaskClick={onTaskClick}
        onTaskToggle={onTaskToggle}
        onTaskSelect={onTaskSelect}
        onTaskFocus={onTaskFocus}
        className={className}
        ariaLabel={ariaLabel}
        testId={testId}
      />
    );
  }

  // When using external DndContext (CrossViewDndProvider), don't wrap in DndProvider
  if (useExternalDndContext) {
    return <SortableTaskListInner {...props} />;
  }

  // Standalone usage: create internal DndProvider
  return (
    <DndProvider renderOverlay={renderOverlay}>
      <SortableTaskListInner {...props} />
    </DndProvider>
  );
}

SortableTaskList.displayName = 'SortableTaskList';
