import { describe, it, expect, vi, beforeEach, type Mock } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import type { DragStartEvent, DragOverEvent, DragEndEvent, DragCancelEvent } from '@dnd-kit/core';
import { useCrossViewDrag } from '../useCrossViewDrag';
import { useTaskStore } from '@/stores/taskStore';
import type { TaskDraggableData, SidebarDroppableData } from '@/types/dnd';

// Mock the task store
vi.mock('@/stores/taskStore', () => ({
  useTaskStore: vi.fn(),
}));

// Helper to create mock TaskDraggableData
function createTaskDraggableData(
  taskId: string,
  currentStatus: 'inbox' | 'today' | 'upcoming' | 'someday' | 'done' | 'archived'
): TaskDraggableData {
  return {
    type: 'task',
    taskId,
    currentStatus,
  };
}

// Helper to create mock SidebarDroppableData
function createSidebarDroppableData(
  targetStatus: 'inbox' | 'today' | 'upcoming' | 'someday'
): SidebarDroppableData {
  return {
    type: 'sidebarTarget',
    targetStatus,
  };
}

// Helper to create mock DragStartEvent
function createMockDragStartEvent(id: string, data?: TaskDraggableData): DragStartEvent {
  return {
    active: {
      id,
      data: { current: data },
      rect: { current: { initial: null, translated: null } },
    },
  } as unknown as DragStartEvent;
}

// Helper to create mock DragOverEvent
function createMockDragOverEvent(
  activeId: string,
  overId: string | null,
  overData?: SidebarDroppableData | TaskDraggableData
): DragOverEvent {
  return {
    active: {
      id: activeId,
      data: { current: undefined },
      rect: { current: { initial: null, translated: null } },
    },
    over: overId
      ? {
          id: overId,
          data: { current: overData },
          rect: null,
          disabled: false,
        }
      : null,
    collisions: null,
  } as unknown as DragOverEvent;
}

// Helper to create mock DragEndEvent
function createMockDragEndEvent(
  activeId: string,
  activeData: TaskDraggableData | undefined,
  overId: string | null,
  overData?: SidebarDroppableData
): DragEndEvent {
  return {
    active: {
      id: activeId,
      data: { current: activeData },
      rect: { current: { initial: null, translated: null } },
    },
    over: overId
      ? {
          id: overId,
          data: { current: overData },
          rect: null,
          disabled: false,
        }
      : null,
    activatorEvent: {} as Event,
    delta: { x: 0, y: 0 },
    collisions: null,
  } as unknown as DragEndEvent;
}

// Helper to create mock DragCancelEvent
function createMockDragCancelEvent(activeId: string): DragCancelEvent {
  return {
    active: {
      id: activeId,
      data: { current: undefined },
      rect: { current: { initial: null, translated: null } },
    },
    activatorEvent: {} as Event,
  } as unknown as DragCancelEvent;
}

describe('useCrossViewDrag', () => {
  let mockMoveTaskToStatus: Mock;

  beforeEach(() => {
    mockMoveTaskToStatus = vi.fn().mockResolvedValue(undefined);
    (useTaskStore as unknown as Mock).mockImplementation(
      (selector: (state: unknown) => unknown) => {
        const mockState = {
          moveTaskToStatus: mockMoveTaskToStatus,
        };
        return selector(mockState);
      }
    );
  });

  describe('initialization', () => {
    it('returns initial state correctly', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      expect(result.current.state).toEqual({
        isDragging: false,
        draggedTaskId: null,
        draggedTaskStatus: null,
        activeDropTarget: null,
      });
      expect(result.current.validTargets).toEqual([]);
    });
  });

  describe('handleDragStart', () => {
    it('sets dragging state when drag starts with a task', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      const taskData = createTaskDraggableData('task-1', 'inbox');
      const event = createMockDragStartEvent('task-1', taskData);

      act(() => {
        result.current.handlers.handleDragStart(event);
      });

      expect(result.current.state).toEqual({
        isDragging: true,
        draggedTaskId: 'task-1',
        draggedTaskStatus: 'inbox',
        activeDropTarget: null,
      });
    });

    it('does not set dragging state for non-task draggables', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      const event = createMockDragStartEvent('other-1', undefined);

      act(() => {
        result.current.handlers.handleDragStart(event);
      });

      expect(result.current.state.isDragging).toBe(false);
    });

    it('does not allow dragging completed tasks', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      const taskData = createTaskDraggableData('task-1', 'done');
      const event = createMockDragStartEvent('task-1', taskData);

      act(() => {
        result.current.handlers.handleDragStart(event);
      });

      expect(result.current.state.isDragging).toBe(false);
    });

    it('does not allow dragging archived tasks', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      const taskData = createTaskDraggableData('task-1', 'archived');
      const event = createMockDragStartEvent('task-1', taskData);

      act(() => {
        result.current.handlers.handleDragStart(event);
      });

      expect(result.current.state.isDragging).toBe(false);
    });
  });

  describe('validTargets calculation', () => {
    it('calculates valid targets excluding current status (inbox)', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      const taskData = createTaskDraggableData('task-1', 'inbox');
      const event = createMockDragStartEvent('task-1', taskData);

      act(() => {
        result.current.handlers.handleDragStart(event);
      });

      expect(result.current.validTargets).toEqual(['today', 'upcoming', 'someday']);
      expect(result.current.validTargets).not.toContain('inbox');
    });

    it('calculates valid targets excluding current status (today)', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      const taskData = createTaskDraggableData('task-1', 'today');
      const event = createMockDragStartEvent('task-1', taskData);

      act(() => {
        result.current.handlers.handleDragStart(event);
      });

      expect(result.current.validTargets).toEqual(['inbox', 'upcoming', 'someday']);
      expect(result.current.validTargets).not.toContain('today');
    });

    it('calculates valid targets excluding current status (upcoming)', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      const taskData = createTaskDraggableData('task-1', 'upcoming');
      const event = createMockDragStartEvent('task-1', taskData);

      act(() => {
        result.current.handlers.handleDragStart(event);
      });

      expect(result.current.validTargets).toEqual(['inbox', 'today', 'someday']);
      expect(result.current.validTargets).not.toContain('upcoming');
    });

    it('calculates valid targets excluding current status (someday)', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      const taskData = createTaskDraggableData('task-1', 'someday');
      const event = createMockDragStartEvent('task-1', taskData);

      act(() => {
        result.current.handlers.handleDragStart(event);
      });

      expect(result.current.validTargets).toEqual(['inbox', 'today', 'upcoming']);
      expect(result.current.validTargets).not.toContain('someday');
    });

    it('returns empty valid targets for completed tasks', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Completed tasks shouldn't start dragging, so validTargets stays empty
      const taskData = createTaskDraggableData('task-1', 'done');
      const event = createMockDragStartEvent('task-1', taskData);

      act(() => {
        result.current.handlers.handleDragStart(event);
      });

      expect(result.current.validTargets).toEqual([]);
    });
  });

  describe('handleDragOver', () => {
    it('updates activeDropTarget when over valid sidebar target', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging from inbox
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Hover over Today sidebar
      const overData = createSidebarDroppableData('today');
      const overEvent = createMockDragOverEvent('task-1', 'sidebar:today', overData);

      act(() => {
        result.current.handlers.handleDragOver(overEvent);
      });

      expect(result.current.state.activeDropTarget).toBe('today');
    });

    it('clears activeDropTarget when over invalid target', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Hover over sidebar
      const overData = createSidebarDroppableData('today');
      act(() => {
        result.current.handlers.handleDragOver(
          createMockDragOverEvent('task-1', 'sidebar:today', overData)
        );
      });

      expect(result.current.state.activeDropTarget).toBe('today');

      // Hover over a task (not sidebar) - activeDropTarget should be cleared
      act(() => {
        result.current.handlers.handleDragOver(
          createMockDragOverEvent('task-1', 'task-2', undefined)
        );
      });

      expect(result.current.state.activeDropTarget).toBeNull();
    });

    it('clears activeDropTarget when over null', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Hover over sidebar
      const overData = createSidebarDroppableData('today');
      act(() => {
        result.current.handlers.handleDragOver(
          createMockDragOverEvent('task-1', 'sidebar:today', overData)
        );
      });

      expect(result.current.state.activeDropTarget).toBe('today');

      // Hover over nothing
      act(() => {
        result.current.handlers.handleDragOver(createMockDragOverEvent('task-1', null, undefined));
      });

      expect(result.current.state.activeDropTarget).toBeNull();
    });
  });

  describe('handleDragEnd', () => {
    it('updates task status on valid sidebar drop', async () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging from inbox
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Drop on Today sidebar
      const overData = createSidebarDroppableData('today');
      const endEvent = createMockDragEndEvent('task-1', taskData, 'sidebar:today', overData);

      await act(async () => {
        await result.current.handlers.handleDragEnd(endEvent);
      });

      expect(mockMoveTaskToStatus).toHaveBeenCalledWith('task-1', 'today');
    });

    it('does not update status when dropped on same status', async () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging from inbox
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Drop on Inbox sidebar (same as current)
      const overData = createSidebarDroppableData('inbox');
      const endEvent = createMockDragEndEvent('task-1', taskData, 'sidebar:inbox', overData);

      await act(async () => {
        await result.current.handlers.handleDragEnd(endEvent);
      });

      expect(mockMoveTaskToStatus).not.toHaveBeenCalled();
    });

    it('resets state after valid drop', async () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      expect(result.current.state.isDragging).toBe(true);

      // Drop on Today
      const overData = createSidebarDroppableData('today');
      const endEvent = createMockDragEndEvent('task-1', taskData, 'sidebar:today', overData);

      await act(async () => {
        await result.current.handlers.handleDragEnd(endEvent);
      });

      expect(result.current.state).toEqual({
        isDragging: false,
        draggedTaskId: null,
        draggedTaskStatus: null,
        activeDropTarget: null,
      });
    });

    it('resets state after invalid drop (no target)', async () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Drop on nothing
      const endEvent = createMockDragEndEvent('task-1', taskData, null, undefined);

      await act(async () => {
        await result.current.handlers.handleDragEnd(endEvent);
      });

      expect(mockMoveTaskToStatus).not.toHaveBeenCalled();
      expect(result.current.state.isDragging).toBe(false);
    });

    it('resets state even on error', async () => {
      mockMoveTaskToStatus.mockRejectedValueOnce(new Error('DB error'));

      const { result } = renderHook(() => useCrossViewDrag());

      // Suppress console.error for this test
      const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);

      // Start dragging
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Drop on Today (will fail)
      const overData = createSidebarDroppableData('today');
      const endEvent = createMockDragEndEvent('task-1', taskData, 'sidebar:today', overData);

      await act(async () => {
        await result.current.handlers.handleDragEnd(endEvent);
      });

      // State should still be reset
      expect(result.current.state.isDragging).toBe(false);

      consoleSpy.mockRestore();
    });

    it('does nothing when dropping on task (not sidebar)', async () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Drop on another task (for reordering, handled elsewhere)
      const endEvent = createMockDragEndEvent('task-1', taskData, 'task-2', undefined);

      await act(async () => {
        await result.current.handlers.handleDragEnd(endEvent);
      });

      expect(mockMoveTaskToStatus).not.toHaveBeenCalled();
    });
  });

  describe('handleDragCancel', () => {
    it('resets all state on cancel', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Hover over target
      const overData = createSidebarDroppableData('today');
      act(() => {
        result.current.handlers.handleDragOver(
          createMockDragOverEvent('task-1', 'sidebar:today', overData)
        );
      });

      expect(result.current.state.isDragging).toBe(true);
      expect(result.current.state.activeDropTarget).toBe('today');

      // Cancel
      act(() => {
        result.current.handlers.handleDragCancel(createMockDragCancelEvent('task-1'));
      });

      expect(result.current.state).toEqual({
        isDragging: false,
        draggedTaskId: null,
        draggedTaskStatus: null,
        activeDropTarget: null,
      });
    });

    it('does not call moveTaskToStatus', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // Cancel
      act(() => {
        result.current.handlers.handleDragCancel(createMockDragCancelEvent('task-1'));
      });

      expect(mockMoveTaskToStatus).not.toHaveBeenCalled();
    });
  });

  describe('isValidDropTarget', () => {
    it('returns true for valid targets', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging from inbox
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      expect(result.current.isValidDropTarget('today')).toBe(true);
      expect(result.current.isValidDropTarget('upcoming')).toBe(true);
      expect(result.current.isValidDropTarget('someday')).toBe(true);
    });

    it('returns false for current status', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging from inbox
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      expect(result.current.isValidDropTarget('inbox')).toBe(false);
    });

    it('returns false for non-droppable statuses', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Start dragging from inbox
      const taskData = createTaskDraggableData('task-1', 'inbox');
      act(() => {
        result.current.handlers.handleDragStart(createMockDragStartEvent('task-1', taskData));
      });

      // 'done' and 'archived' are not droppable targets
      expect(result.current.isValidDropTarget('done')).toBe(false);
      expect(result.current.isValidDropTarget('archived')).toBe(false);
    });

    it('returns false when not dragging', () => {
      const { result } = renderHook(() => useCrossViewDrag());

      // Not dragging yet
      expect(result.current.isValidDropTarget('today')).toBe(false);
      expect(result.current.isValidDropTarget('inbox')).toBe(false);
    });
  });
});
