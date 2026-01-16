// src/components/task/VirtualTaskList.tsx
import React, {
  useEffect,
  useMemo,
  useRef,
  useCallback,
  forwardRef,
  useImperativeHandle,
} from 'react';
import { FixedSizeList as List, areEqual } from 'react-window';
import { AutoSizer } from 'react-virtualized-auto-sizer';
import { cn } from '@/lib/cn';
import { TaskItem } from './TaskItem';
import { useUIStore, selectJustCreatedTaskId, selectRemovingTaskIds } from '@/stores/uiStore';
import { ANIMATION_DURATION_MS } from '@/lib/constants/animation';
import type { Task } from '@/types';

/**
 * Height of each task item in pixels.
 * Must match the actual rendered height of TaskItem for accurate scrolling.
 * CSS enforces this height exactly via .virtual-task-row class.
 */
export const ITEM_HEIGHT = 44;

/**
 * Number of items to render outside the visible area.
 * Higher values improve scroll smoothness but increase DOM nodes.
 * Value of 5 ensures active item exists in DOM during keyboard navigation.
 */
const OVERSCAN_COUNT = 5;

/**
 * Imperative handle exposed by VirtualTaskList via ref.
 * Used for programmatic scrolling from parent components.
 */
export interface VirtualTaskListHandle {
  /** Scroll to bring the task with the given ID into view */
  scrollToItem: (taskId: string) => void;
}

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
  selectedTaskId: string | null | undefined;
  onTaskSelect: ((task: Task) => void) | undefined;
  onTaskToggle: ((taskId: string, completed: boolean) => void) | undefined;
  onTaskDelete: ((taskId: string) => void) | undefined;
  totalCount: number;
  justCreatedTaskId: string | null;
  removingTaskIds: string[];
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
 * Row renderer for virtualized list.
 * Uses react-window's areEqual helper for memoization.
 */
function RowComponent({ data, index, style }: RowProps) {
  const {
    tasks,
    selectedTaskId,
    onTaskSelect,
    onTaskToggle,
    totalCount,
    justCreatedTaskId,
    removingTaskIds,
  } = data;
  const task = tasks[index];

  // Hooks must be called unconditionally
  const handleClick = useCallback(() => {
    if (task) {
      onTaskSelect?.(task);
    }
  }, [onTaskSelect, task]);

  const handleToggleComplete = useCallback(
    (_taskId: string, completed: boolean) => {
      if (task?.id) {
        onTaskToggle?.(task.id, completed);
      }
    },
    [onTaskToggle, task]
  );

  // Early return after hooks
  if (!task?.id) return null;

  const isSelected = task.id === selectedTaskId;
  const isEntering = task.id === justCreatedTaskId;
  const isExiting = removingTaskIds.includes(task.id);

  // Merge react-window positioning with fixed height enforcement
  const rowStyle: React.CSSProperties = {
    ...style,
    height: ITEM_HEIGHT,
    minHeight: ITEM_HEIGHT,
    maxHeight: ITEM_HEIGHT,
    overflow: 'hidden',
    contain: 'layout paint',
  };

  return (
    <div
      style={rowStyle}
      className="virtual-task-row"
      role="option"
      id={`task-option-${task.id}`}
      aria-selected={isSelected}
      aria-posinset={index + 1}
      aria-setsize={totalCount}
    >
      <TaskItem
        task={task}
        isSelected={isSelected}
        tabIndex={-1}
        id={`task-${task.id}`}
        onToggleComplete={handleToggleComplete}
        onClick={handleClick}
        isEntering={isEntering}
        isExiting={isExiting}
      />
    </div>
  );
}

// Use react-window's areEqual for efficient memoization
const Row = React.memo(
  RowComponent,
  areEqual as (prevProps: RowProps, nextProps: RowProps) => boolean
);

Row.displayName = 'VirtualTaskListRow';

/**
 * VirtualTaskList renders a virtualized list of tasks using react-window.
 *
 * Features:
 * - Always uses virtualization (no threshold switching) for consistent behavior
 * - Smooth 60fps scrolling with 1000+ items
 * - Automatic scroll-to-selection when selectedTaskId changes
 * - Proper ARIA attributes for accessibility (listbox pattern with aria-activedescendant)
 * - Stable itemKey using task.id for correct reconciliation during reorder/filter
 * - Memoized rendering for optimal performance
 * - Imperative scrollToItem API via ref for keyboard navigation
 *
 * DnD Integration Notes (for future implementation):
 * - Use @dnd-kit with DragOverlay pattern for virtualization compatibility
 * - DragOverlay renders outside the virtualized list, avoiding unmount issues
 * - Auto-scroll during drag: use @dnd-kit's useDndMonitor with scrollToItem
 * - The stable itemKey by task.id supports dnd-kit integration
 *
 * @example
 * ```tsx
 * const listRef = useRef<VirtualTaskListHandle>(null);
 *
 * <VirtualTaskList
 *   ref={listRef}
 *   tasks={tasks}
 *   selectedTaskId={selectedId}
 *   onTaskSelect={handleSelect}
 *   onTaskToggle={handleToggle}
 * />
 *
 * // Programmatic scroll
 * listRef.current?.scrollToItem('task-123');
 * ```
 */
export const VirtualTaskList = forwardRef<VirtualTaskListHandle, VirtualTaskListProps>(
  function VirtualTaskList(
    {
      tasks,
      selectedTaskId,
      onTaskSelect,
      onTaskToggle,
      onTaskDelete,
      className,
      'aria-label': ariaLabel = 'Task list',
      'data-testid': testId = 'virtual-task-list',
    },
    ref
  ) {
    const listRef = useRef<List<ItemData>>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    const prevSelectedIdRef = useRef<string | null | undefined>(null);

    // Animation state from uiStore
    const justCreatedTaskId = useUIStore(selectJustCreatedTaskId);
    const removingTaskIds = useUIStore(selectRemovingTaskIds);
    const setJustCreatedTaskId = useUIStore((s) => s.setJustCreatedTaskId);

    // Clear justCreatedTaskId after animation completes
    useEffect(() => {
      if (justCreatedTaskId) {
        const timer = setTimeout(() => {
          setJustCreatedTaskId(null);
        }, ANIMATION_DURATION_MS);
        return () => clearTimeout(timer);
      }
    }, [justCreatedTaskId, setJustCreatedTaskId]);

    // Memoize id->index map for efficient lookups
    const taskIndexMap = useMemo(() => {
      const map = new Map<string, number>();
      tasks.forEach((task, index) => map.set(task.id, index));
      return map;
    }, [tasks]);

    // Imperative handle for parent components to trigger scroll
    const scrollToItemByTaskId = useCallback(
      (taskId: string) => {
        if (!listRef.current) return;
        const index = taskIndexMap.get(taskId);
        if (index !== undefined) {
          listRef.current.scrollToItem(index, 'smart');
        }
      },
      [taskIndexMap]
    );

    useImperativeHandle(
      ref,
      () => ({
        scrollToItem: scrollToItemByTaskId,
      }),
      [scrollToItemByTaskId]
    );

    // Stable itemData reference to prevent unnecessary re-renders
    const itemData = useMemo<ItemData>(
      () => ({
        tasks,
        selectedTaskId,
        onTaskSelect,
        onTaskToggle,
        onTaskDelete,
        totalCount: tasks.length,
        justCreatedTaskId,
        removingTaskIds,
      }),
      [
        tasks,
        selectedTaskId,
        onTaskSelect,
        onTaskToggle,
        onTaskDelete,
        justCreatedTaskId,
        removingTaskIds,
      ]
    );

    // Stable item key function using task.id for correct reconciliation
    // This prevents row reuse bugs during reorder/filter/insert operations
    const itemKey = useCallback(
      (index: number, data: ItemData) => data.tasks[index]?.id ?? `empty-${String(index)}`,
      []
    );

    // Render prop for AutoSizer v2 API - must be before early return for hooks rules
    const renderAutoSizerContent = useCallback(
      ({ height, width }: { height: number | undefined; width: number | undefined }) => {
        // Guard against undefined or zero dimensions (container not yet measured)
        if (!height || !width || height === 0 || width === 0) {
          return null;
        }

        return (
          <List
            ref={listRef}
            height={height}
            width={width}
            itemCount={tasks.length}
            itemSize={ITEM_HEIGHT}
            itemData={itemData}
            itemKey={itemKey}
            overscanCount={OVERSCAN_COUNT}
          >
            {Row}
          </List>
        );
      },
      [tasks.length, itemData, itemKey]
    );

    // Scroll to selection only when selectedTaskId actually changes
    useEffect(() => {
      if (selectedTaskId !== prevSelectedIdRef.current) {
        prevSelectedIdRef.current = selectedTaskId;
        if (selectedTaskId) {
          scrollToItemByTaskId(selectedTaskId);
        }
      }
    }, [selectedTaskId, scrollToItemByTaskId]);

    // Determine aria-activedescendant - only set when item exists in DOM
    // The overscan count ensures the selected item is typically rendered
    const ariaActiveDescendant =
      selectedTaskId && taskIndexMap.has(selectedTaskId)
        ? `task-option-${selectedTaskId}`
        : undefined;

    // Empty state - return accessible empty listbox
    if (tasks.length === 0) {
      return (
        <div
          ref={containerRef}
          role="listbox"
          aria-label={ariaLabel}
          tabIndex={0}
          className={cn('focus-visible:outline-none', className)}
          data-testid={testId}
        />
      );
    }

    // Always use virtualization for consistent behavior
    return (
      <div
        ref={containerRef}
        role="listbox"
        aria-label={ariaLabel}
        aria-activedescendant={ariaActiveDescendant}
        tabIndex={0}
        className={cn('min-h-0 focus-visible:outline-none', className)}
        style={{ height: '100%', width: '100%', contain: 'layout paint' }}
        data-testid={testId}
      >
        <AutoSizer renderProp={renderAutoSizerContent} />
      </div>
    );
  }
);

VirtualTaskList.displayName = 'VirtualTaskList';
