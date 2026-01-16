// src/components/task/VirtualTaskList.tsx
import React, { useEffect, useMemo, useRef, useCallback } from 'react';
import { FixedSizeList as List } from 'react-window';
import { AutoSizer } from 'react-virtualized-auto-sizer';
import { cn } from '@/lib/cn';
import { TaskItem } from './TaskItem';
import type { Task } from '@/types';

/**
 * Height of each task item in pixels.
 * Must match the actual rendered height of TaskItem for accurate scrolling.
 */
const ITEM_HEIGHT = 44;

/**
 * Number of items to render outside the visible area.
 * Higher values improve scroll smoothness but increase DOM nodes.
 */
const OVERSCAN_COUNT = 5;

/**
 * Minimum number of items before virtualization kicks in.
 * Below this threshold, all items render without react-window.
 */
const VIRTUALIZATION_THRESHOLD = 100;

export interface VirtualTaskListProps {
  /** Array of tasks to display */
  tasks: Task[];
  /** Currently selected task ID */
  selectedTaskId?: string | null;
  /** Callback when a task is selected (clicked) */
  onTaskSelect?: (task: Task) => void;
  /** Callback when a task's completion status is toggled */
  onTaskToggle?: (taskId: string, completed: boolean) => void;
  /** Callback when a task is deleted */
  onTaskDelete?: (taskId: string) => void;
  /** Additional CSS classes for the container */
  className?: string;
  /** Accessible label for the list */
  'aria-label'?: string;
  /** Test ID for testing */
  'data-testid'?: string;
}

/**
 * Data passed to each row via react-window's itemData prop.
 * Memoized to prevent unnecessary re-renders.
 */
interface ItemData {
  tasks: Task[];
  selectedTaskId?: string | null;
  onTaskSelect?: (task: Task) => void;
  onTaskToggle?: (taskId: string, completed: boolean) => void;
  onTaskDelete?: (taskId: string) => void;
  totalCount: number;
}

/**
 * Props passed to the Row component from react-window.
 */
interface RowProps {
  data: ItemData;
  index: number;
  style: React.CSSProperties;
}

/**
 * Memoized row renderer for virtualized list.
 * Note: TaskItem already renders role="option" with aria-selected,
 * so we only provide a positioning wrapper here.
 */
function RowComponent({ data, index, style }: RowProps) {
  const { tasks, selectedTaskId, onTaskSelect, onTaskToggle } = data;
  const task = tasks[index];
  const taskId = task?.id;

  // Hooks must be called unconditionally, so we create stable callbacks first
  const handleClick = useCallback(() => {
    if (task) {
      onTaskSelect?.(task);
    }
  }, [onTaskSelect, task]);

  const handleToggleComplete = useCallback(
    (_taskId: string, completed: boolean) => {
      if (taskId) {
        onTaskToggle?.(taskId, completed);
      }
    },
    [onTaskToggle, taskId]
  );

  // Early return after hooks
  if (!task || !taskId) return null;

  const isSelected = taskId === selectedTaskId;

  // The style prop from react-window handles absolute positioning
  // TaskItem already provides role="option" and aria-selected
  return (
    <div style={style}>
      <TaskItem
        task={task}
        isSelected={isSelected}
        tabIndex={isSelected ? 0 : -1}
        id={`task-${taskId}`}
        onToggleComplete={handleToggleComplete}
        onClick={handleClick}
      />
    </div>
  );
}

const Row = React.memo(RowComponent);

Row.displayName = 'VirtualTaskListRow';

/**
 * Custom outer element for the virtualized list.
 * Provides proper ARIA attributes for accessibility.
 */
const OuterElement = React.forwardRef<
  HTMLDivElement,
  React.HTMLAttributes<HTMLDivElement> & { 'aria-label'?: string }
>((props, ref) => {
  // Extract aria-label from itemData which is passed via data-aria-label
  const ariaLabel = props['data-aria-label' as keyof typeof props] as string | undefined;

  return <div ref={ref} role="listbox" aria-label={ariaLabel} {...props} />;
});

OuterElement.displayName = 'VirtualListOuter';

/**
 * VirtualTaskList renders a virtualized list of tasks using react-window.
 *
 * Features:
 * - Virtualization for 100+ items (configurable threshold)
 * - Smooth 60fps scrolling with 1000+ items
 * - Automatic scroll-to-selection when selectedTaskId changes
 * - Falls back to non-virtualized rendering for small lists
 * - Proper ARIA attributes for accessibility
 * - Memoized rendering for optimal performance
 *
 * DnD Integration Notes (for future implementation):
 * - Use @dnd-kit with DragOverlay pattern for virtualization compatibility
 * - DragOverlay renders outside the virtualized list, avoiding unmount issues
 * - Auto-scroll during drag: use @dnd-kit's useDndMonitor with scrollToItem
 * - Drop zones work on visible items; sensor should handle scroll-to-reveal
 *
 * @example
 * ```tsx
 * <VirtualTaskList
 *   tasks={tasks}
 *   selectedTaskId={selectedId}
 *   onTaskSelect={handleSelect}
 *   onTaskToggle={handleToggle}
 * />
 * ```
 */
export function VirtualTaskList({
  tasks,
  selectedTaskId,
  onTaskSelect,
  onTaskToggle,
  onTaskDelete,
  className,
  'aria-label': ariaLabel = 'Task list',
  'data-testid': testId = 'virtual-task-list',
}: VirtualTaskListProps) {
  const listRef = useRef<List<ItemData>>(null);
  const prevSelectedIdRef = useRef<string | null | undefined>(null);

  // Memoize id->index map for efficient lookups
  const taskIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    tasks.forEach((task, index) => map.set(task.id, index));
    return map;
  }, [tasks]);

  // Stable itemData reference to prevent unnecessary re-renders
  const itemData = useMemo<ItemData>(
    () => ({
      tasks,
      selectedTaskId,
      onTaskSelect,
      onTaskToggle,
      onTaskDelete,
      totalCount: tasks.length,
    }),
    [tasks, selectedTaskId, onTaskSelect, onTaskToggle, onTaskDelete]
  );

  // Stable item key function using task.id for correct reconciliation
  const itemKey = useCallback(
    (index: number, data: ItemData) => data.tasks[index]?.id ?? index,
    []
  );

  // Scroll to selection only when selectedTaskId actually changes
  useEffect(() => {
    if (selectedTaskId !== prevSelectedIdRef.current) {
      prevSelectedIdRef.current = selectedTaskId;
      if (selectedTaskId && listRef.current) {
        const index = taskIndexMap.get(selectedTaskId);
        if (index !== undefined) {
          // scrollToItem is a method on FixedSizeList that scrolls to the item at the given index
          (listRef.current as { scrollToItem: (index: number, align?: string) => void }).scrollToItem(
            index,
            'smart'
          );
        }
      }
    }
  }, [selectedTaskId, taskIndexMap]);

  // Non-virtualized path for small lists (maintains identical semantics)
  // TaskItem already renders role="option" with aria-selected
  if (tasks.length < VIRTUALIZATION_THRESHOLD) {
    return (
      <div className={className} role="listbox" aria-label={ariaLabel} data-testid={testId}>
        {tasks.map((task) => {
          const isSelected = task.id === selectedTaskId;
          return (
            <TaskItem
              key={task.id}
              task={task}
              isSelected={isSelected}
              tabIndex={isSelected ? 0 : -1}
              id={`task-${task.id}`}
              onToggleComplete={(_, completed) => onTaskToggle?.(task.id, completed)}
              onClick={() => onTaskSelect?.(task)}
            />
          );
        })}
      </div>
    );
  }

  // Virtualized path for large lists
  return (
    <div
      className={cn('min-h-0', className)}
      style={{ height: '100%', width: '100%', contain: 'strict' }}
      data-testid={testId}
    >
      <AutoSizer>
        {({ height, width }: { height: number; width: number }) => (
          <List
            ref={listRef}
            height={height}
            width={width}
            itemCount={tasks.length}
            itemSize={ITEM_HEIGHT}
            itemData={itemData}
            itemKey={itemKey}
            overscanCount={OVERSCAN_COUNT}
            outerElementType={OuterElement}
            // Pass aria-label via data attribute for OuterElement
            {...({ 'data-aria-label': ariaLabel } as React.HTMLAttributes<HTMLElement>)}
          >
            {Row}
          </List>
        )}
      </AutoSizer>
    </div>
  );
}

VirtualTaskList.displayName = 'VirtualTaskList';
